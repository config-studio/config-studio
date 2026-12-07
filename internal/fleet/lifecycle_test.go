package fleet

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"sync/atomic"
	"testing"

	"config-studio/internal/secrets"
)

func TestUpgradeAgentViaREST(t *testing.T) {
	tmp := t.TempDir()
	secMgr, err := secrets.NewManager(tmp)
	if err != nil {
		t.Fatalf("secrets.NewManager failed: %v", err)
	}
	_ = secMgr.Set(secrets.SecretItem{
		SecretMeta: secrets.SecretMeta{ID: "agent:rest-node", Title: "Agent Creds", Type: "agent_credentials"},
		Value:      `{"keyId":"cs_master","secret":"JBSWY3DPEHPK3PXP"}`,
	})

	agentsDir := filepath.Join(tmp, "agents")
	_ = os.MkdirAll(agentsDir, 0755)
	_ = os.WriteFile(filepath.Join(agentsDir, "config-studio-agent-linux-amd64"), []byte("\x7fELF-test-bin"), 0755)

	var upgraded atomic.Bool
	var pollCount atomic.Int32
	agentServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/api/status" {
			ver := "2.3.26"
			if upgraded.Load() {
				if pollCount.Add(1) == 1 {
					// Simulate brief downtime during restart
					http.Error(w, "restarting", http.StatusServiceUnavailable)
					return
				}
				ver = "2.3.27"
			}
			_ = json.NewEncoder(w).Encode(map[string]any{
				"status":  "online",
				"version": ver,
				"os":      "linux",
				"arch":    "amd64",
			})
			return
		}
		if r.URL.Path == "/api/agent/upgrade" && r.Method == http.MethodPost {
			if r.Header.Get("X-SHA256") == "" || r.Header.Get("Authorization") == "" {
				http.Error(w, "missing headers", http.StatusBadRequest)
				return
			}
			upgraded.Store(true)
			_ = json.NewEncoder(w).Encode(map[string]any{"success": true, "restarting": true})
			return
		}
		http.NotFound(w, r)
	}))
	defer agentServer.Close()

	mgr, err := NewManager(tmp)
	if err != nil {
		t.Fatalf("NewManager failed: %v", err)
	}
	_ = mgr.AddOrUpdateServer(ServerNode{
		ID:   "rest-node",
		Name: "REST Node",
		Connection: ConnectionConfig{
			Agent: &AgentConnectionConfig{
				Enabled:     true,
				URL:         agentServer.URL,
				VaultSecret: "agent:rest-node",
			},
		},
	})

	res, err := mgr.InstallAgent(context.Background(), "rest-node", InstallAgentOptions{
		AgentsDir:   agentsDir,
		UpgradeOnly: true,
	}, nil, secMgr)
	if err != nil || res == nil || !res.Success {
		t.Fatalf("InstallAgent REST upgrade failed: err=%v res=%+v", err, res)
	}
}

func TestUninstallAgentViaREST(t *testing.T) {
	tmp := t.TempDir()
	secMgr, err := secrets.NewManager(tmp)
	if err != nil {
		t.Fatalf("secrets.NewManager failed: %v", err)
	}
	_ = secMgr.Set(secrets.SecretItem{
		SecretMeta: secrets.SecretMeta{ID: "agent:rest-del", Title: "Agent Creds", Type: "agent_credentials"},
		Value:      `{"keyId":"cs_master","secret":"JBSWY3DPEHPK3PXP"}`,
	})

	var gotRemoveCfg atomic.Bool
	agentServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/api/agent/uninstall" && r.Method == http.MethodPost {
			var body struct {
				RemoveConfig bool `json:"removeConfig"`
			}
			_ = json.NewDecoder(r.Body).Decode(&body)
			gotRemoveCfg.Store(body.RemoveConfig)
			_ = json.NewEncoder(w).Encode(map[string]any{"success": true, "uninstalling": true})
			return
		}
		http.NotFound(w, r)
	}))
	defer agentServer.Close()

	mgr, err := NewManager(tmp)
	if err != nil {
		t.Fatalf("NewManager failed: %v", err)
	}
	_ = mgr.AddOrUpdateServer(ServerNode{
		ID:   "rest-del",
		Name: "REST Del",
		Connection: ConnectionConfig{
			Agent: &AgentConnectionConfig{
				Enabled:     true,
				URL:         agentServer.URL,
				VaultSecret: "agent:rest-del",
			},
		},
	})

	res, err := mgr.UninstallAgent(context.Background(), "rest-del", UninstallAgentOptions{RemoveConfig: true}, nil, secMgr)
	if err != nil || res == nil || !res.Success || res.Method != "rest" {
		t.Fatalf("UninstallAgent REST failed: err=%v res=%+v", err, res)
	}
	if !gotRemoveCfg.Load() {
		t.Fatalf("expected removeConfig=true to reach agent")
	}
}
