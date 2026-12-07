package server

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"config-studio/internal/config"
	"config-studio/internal/fleet"
	appfs "config-studio/internal/fs"
	"config-studio/internal/secrets"
)

func TestDeleteServerDeleteSecretParamAndUninstallEndpoint(t *testing.T) {
	tmpDir := t.TempDir()
	cfgMgr, _ := config.NewManager(tmpDir)
	fsSvc, _ := appfs.NewService(tmpDir)
	fleetMgr, _ := fleet.NewManager(tmpDir)
	secMgr, _ := secrets.NewManager(tmpDir)
	srv := NewServer(Config{}, cfgMgr, fsSvc, nil, nil, nil, secMgr, fleetMgr)

	_ = secMgr.Set(secrets.SecretItem{
		SecretMeta: secrets.SecretMeta{ID: "agent:keep-sec", Title: "Keep", Type: "agent_credentials"},
		Value:      `{"keyId":"k1","secret":"JBSWY3DPEHPK3PXP"}`,
	})
	_ = fleetMgr.AddOrUpdateServer(fleet.ServerNode{
		ID:   "keep-sec",
		Name: "Keep Secret Node",
		Connection: fleet.ConnectionConfig{
			Agent: &fleet.AgentConnectionConfig{Enabled: true, URL: "http://127.0.0.1:9999", VaultSecret: "agent:keep-sec"},
		},
	})

	// 1. DELETE ?deleteSecret=false preserves Vault secret
	delReq := httptest.NewRequest(http.MethodDelete, "/api/servers/keep-sec?deleteSecret=false", nil)
	delReq.SetPathValue("id", "keep-sec")
	delW := httptest.NewRecorder()
	srv.handleDeleteServer(delW, delReq)
	if delW.Code != http.StatusOK {
		t.Fatalf("DELETE failed: %d %s", delW.Code, delW.Body.String())
	}
	if val, err := secMgr.Get("agent:keep-sec"); err != nil || val == "" {
		t.Fatalf("expected secret to be preserved when deleteSecret=false, got err=%v val=%q", err, val)
	}

	// 2. POST /api/servers/{id}/uninstall-agent with legacy 404 agent returns unsupported=true + manualCmd
	legacyAgent := httptest.NewServer(http.NotFoundHandler())
	defer legacyAgent.Close()

	_ = secMgr.Set(secrets.SecretItem{
		SecretMeta: secrets.SecretMeta{ID: "agent:legacy-1", Title: "Legacy", Type: "agent_credentials"},
		Value:      `{"keyId":"k2","secret":"JBSWY3DPEHPK3PXP"}`,
	})
	_ = fleetMgr.AddOrUpdateServer(fleet.ServerNode{
		ID:   "legacy-1",
		Name: "Legacy Node",
		Connection: fleet.ConnectionConfig{
			Agent: &fleet.AgentConnectionConfig{Enabled: true, URL: legacyAgent.URL, VaultSecret: "agent:legacy-1"},
		},
	})

	unReq := httptest.NewRequest(http.MethodPost, "/api/servers/uninstall-agent/legacy-1", bytes.NewBufferString(`{"removeConfig":true}`))
	unReq.SetPathValue("id", "legacy-1")
	unW := httptest.NewRecorder()
	srv.handleUninstallAgent(unW, unReq)
	if unW.Code != http.StatusOK {
		t.Fatalf("handleUninstallAgent failed: %d %s", unW.Code, unW.Body.String())
	}
	var unRes fleet.UninstallAgentResult
	if err := json.Unmarshal(unW.Body.Bytes(), &unRes); err != nil {
		t.Fatalf("unmarshal failed: %v", err)
	}
	if unRes.Success || !unRes.Unsupported || unRes.ManualCmd == "" {
		t.Fatalf("expected unsupported=true with manualCmd, got %+v", unRes)
	}
}
