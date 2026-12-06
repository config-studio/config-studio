package server

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"config-studio/internal/config"
	"config-studio/internal/hosts"
)

func TestHostToSSHConfig(t *testing.T) {
	h := &hosts.Host{
		Host:       "10.0.0.5",
		Port:       2222,
		User:       "deploy",
		AuthType:   hosts.AuthTypePassword,
		IdentityID: "id-1",
		Password:   "s3cr3t",
		PrivateKey: "KEY",
		Passphrase: "PASS",
		ProxyJump:  "bastion.example.com",
		TimeoutSec: 15,
	}
	cfg := HostToSSHConfig(h)
	if cfg == nil {
		t.Fatal("expected non-nil ssh.Config")
	}
	if cfg.Host != h.Host || cfg.Port != 2222 || cfg.User != "deploy" || cfg.Password != "s3cr3t" || cfg.TimeoutSec != 15 {
		t.Fatalf("unexpected mapped fields: %+v", cfg)
	}
	if cfg.JumpHost == nil || cfg.JumpHost.Host != "bastion.example.com" {
		t.Fatalf("expected JumpHost to be mapped, got %+v", cfg.JumpHost)
	}
}

func TestUntrustedProxyBlocked403AndAuthStatus(t *testing.T) {
	cfgMgr, err := config.NewManager(t.TempDir())
	if err != nil {
		t.Fatalf("NewManager failed: %v", err)
	}
	srv := NewServer(Config{}, cfgMgr, nil, nil, nil, nil, nil)

	// 1. /api/settings from non-loopback IP with X-Forwarded-For should return 403 untrusted_proxy
	req := httptest.NewRequest(http.MethodGet, "/api/settings", nil)
	req.RemoteAddr = "172.18.0.10:54321"
	req.Header.Set("X-Forwarded-For", "203.0.113.5")
	req.Header.Set("X-ConfigStudio-Web", "1")
	rec := httptest.NewRecorder()
	srv.handler.ServeHTTP(rec, req)

	if rec.Code != http.StatusForbidden {
		t.Fatalf("expected 403, got %d: %s", rec.Code, rec.Body.String())
	}
	var body map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("failed to decode 403 body: %v", err)
	}
	if body["error"] != "untrusted_proxy" || body["remoteAddr"] != "172.18.0.10" {
		t.Fatalf("unexpected untrusted_proxy body: %+v", body)
	}

	// 2. /api/auth/status should report untrustedProxy=true
	statusReq := httptest.NewRequest(http.MethodGet, "/api/auth/status", nil)
	statusReq.RemoteAddr = "172.18.0.10:54321"
	statusReq.Header.Set("X-Forwarded-For", "203.0.113.5")
	statusRec := httptest.NewRecorder()
	srv.handler.ServeHTTP(statusRec, statusReq)

	if statusRec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", statusRec.Code)
	}
	var statusBody map[string]any
	_ = json.Unmarshal(statusRec.Body.Bytes(), &statusBody)
	if statusBody["untrustedProxy"] != true || statusBody["remoteAddr"] != "172.18.0.10" {
		t.Fatalf("expected untrustedProxy=true in auth status, got %+v", statusBody)
	}
	if _, hasBranding := statusBody["branding"]; hasBranding {
		t.Fatalf("expected no branding in auth status for untrusted proxy, got %+v", statusBody)
	}

	// 3. Trusted loopback client should receive safe public branding
	trustedReq := httptest.NewRequest(http.MethodGet, "/api/auth/status", nil)
	trustedReq.RemoteAddr = "127.0.0.1:12345"
	trustedRec := httptest.NewRecorder()
	srv.handler.ServeHTTP(trustedRec, trustedReq)

	if trustedRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for loopback auth status, got %d", trustedRec.Code)
	}
	var trustedBody map[string]any
	_ = json.Unmarshal(trustedRec.Body.Bytes(), &trustedBody)
	branding, ok := trustedBody["branding"].(map[string]any)
	if !ok {
		t.Fatalf("expected branding object in trusted auth status, got %+v", trustedBody)
	}
	if branding["themeMode"] != "dark" || branding["loginParticlesEnabled"] != true || branding["accentColor"] == "" || branding["baseColor"] == "" {
		t.Fatalf("unexpected branding payload: %+v", branding)
	}
}

func TestUpdateSettingsInvalidatesOtherSessions(t *testing.T) {
	cfgMgr, err := config.NewManager(t.TempDir())
	if err != nil {
		t.Fatalf("NewManager failed: %v", err)
	}
	srv := NewServer(Config{}, cfgMgr, nil, nil, nil, nil, nil)

	srv.sessionsMu.Lock()
	srv.sessions["current-tok"] = time.Now().Add(time.Hour)
	srv.sessions["other-tok"] = time.Now().Add(time.Hour)
	srv.sessionsMu.Unlock()

	payload := []byte(`{"authEnabled":true,"authUser":"admin","authPass":"newpass123"}`)
	req := httptest.NewRequest(http.MethodPost, "/api/settings", bytes.NewReader(payload))
	req.RemoteAddr = "127.0.0.1:12345"
	req.AddCookie(&http.Cookie{Name: "cs_session", Value: "current-tok"})
	rec := httptest.NewRecorder()
	srv.handler.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
	}

	srv.sessionsMu.RLock()
	_, currentExists := srv.sessions["current-tok"]
	_, otherExists := srv.sessions["other-tok"]
	srv.sessionsMu.RUnlock()

	if !currentExists {
		t.Fatalf("expected current session to remain valid")
	}
	if otherExists {
		t.Fatalf("expected other sessions to be invalidated on auth change")
	}
}

func TestUIStateRoundTrip(t *testing.T) {
	cfgMgr, err := config.NewManager(t.TempDir())
	if err != nil {
		t.Fatalf("NewManager failed: %v", err)
	}
	srv := NewServer(Config{}, cfgMgr, nil, nil, nil, nil, nil)

	putBody := []byte(`{"openTabs":[{"root":"ws1","path":"app.yaml"}],"activeTabKey":"ws1:app.yaml","recentFiles":[{"name":"app.yaml","root":"ws1","path":"app.yaml","openedAt":"2026-12-07T02:00:00Z"}]}`)
	putReq := httptest.NewRequest(http.MethodPut, "/api/ui-state", bytes.NewReader(putBody))
	putReq.RemoteAddr = "127.0.0.1:12345"
	putReq.Header.Set("X-ConfigStudio-Web", "1")
	putRec := httptest.NewRecorder()
	srv.handler.ServeHTTP(putRec, putReq)
	if putRec.Code != http.StatusOK {
		t.Fatalf("PUT /api/ui-state expected 200, got %d: %s", putRec.Code, putRec.Body.String())
	}

	getReq := httptest.NewRequest(http.MethodGet, "/api/ui-state", nil)
	getReq.RemoteAddr = "127.0.0.1:12345"
	getReq.Header.Set("X-ConfigStudio-Web", "1")
	getRec := httptest.NewRecorder()
	srv.handler.ServeHTTP(getRec, getReq)
	if getRec.Code != http.StatusOK {
		t.Fatalf("GET /api/ui-state expected 200, got %d", getRec.Code)
	}

	var got UIState
	if err := json.Unmarshal(getRec.Body.Bytes(), &got); err != nil {
		t.Fatalf("failed to decode ui state: %v", err)
	}
	if got.ActiveTabKey != "ws1:app.yaml" || len(got.OpenTabs) != 1 || len(got.RecentFiles) != 1 {
		t.Fatalf("unexpected ui state: %+v", got)
	}
}

func TestAuthEnableRequiresPasswordAndPartialUpdatePreservesFlags(t *testing.T) {
	cfgMgr, err := config.NewManager(t.TempDir())
	if err != nil {
		t.Fatalf("NewManager failed: %v", err)
	}
	if cfgMgr.Get().HasAuthPass {
		t.Fatalf("expected clean install HasAuthPass=false")
	}

	srv := NewServer(Config{}, cfgMgr, nil, nil, nil, nil, nil)

	// 1. Enabling auth without password on clean install -> 400
	req := httptest.NewRequest(http.MethodPost, "/api/settings", bytes.NewReader([]byte(`{"authEnabled":true}`)))
	req.RemoteAddr = "127.0.0.1:12345"
	req.Header.Set("X-ConfigStudio-Web", "1")
	rec := httptest.NewRecorder()
	srv.handler.ServeHTTP(rec, req)
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 when enabling auth without password, got %d: %s", rec.Code, rec.Body.String())
	}

	// 2. Enable with password -> OK, HasAuthPass=true
	req2 := httptest.NewRequest(http.MethodPost, "/api/settings", bytes.NewReader([]byte(`{"authEnabled":true,"authPass":"s3cr3t!"}`)))
	req2.RemoteAddr = "127.0.0.1:12345"
	req2.Header.Set("X-ConfigStudio-Web", "1")
	rec2 := httptest.NewRecorder()
	srv.handler.ServeHTTP(rec2, req2)
	if rec2.Code != http.StatusOK {
		t.Fatalf("expected 200 enabling auth with password, got %d: %s", rec2.Code, rec2.Body.String())
	}

	// 3. Partial update (themeMode only) must NOT reset AuthEnabled / HasAuthPass / StructureGuardEnabled / LoginParticlesEnabled
	srv.sessionsMu.Lock()
	srv.sessions["test-tok"] = time.Now().Add(time.Hour)
	srv.sessionsMu.Unlock()

	req3 := httptest.NewRequest(http.MethodPost, "/api/settings", bytes.NewReader([]byte(`{"themeMode":"light"}`)))
	req3.RemoteAddr = "127.0.0.1:12345"
	req3.Header.Set("X-ConfigStudio-Web", "1")
	req3.AddCookie(&http.Cookie{Name: "cs_session", Value: "test-tok"})
	rec3 := httptest.NewRecorder()
	srv.handler.ServeHTTP(rec3, req3)
	if rec3.Code != http.StatusOK {
		t.Fatalf("expected 200 for partial update, got %d: %s", rec3.Code, rec3.Body.String())
	}
	afterPartial := cfgMgr.Get()
	if !afterPartial.AuthEnabled || !afterPartial.HasAuthPass || !afterPartial.StructureGuardEnabled || !afterPartial.LoginParticlesEnabled || afterPartial.ThemeMode != "light" {
		t.Fatalf("partial update corrupted flags: %+v", afterPartial)
	}

	// 4. Disable auth -> clears password; re-enabling without password -> 400
	req4 := httptest.NewRequest(http.MethodPost, "/api/settings", bytes.NewReader([]byte(`{"authEnabled":false}`)))
	req4.RemoteAddr = "127.0.0.1:12345"
	req4.Header.Set("X-ConfigStudio-Web", "1")
	req4.AddCookie(&http.Cookie{Name: "cs_session", Value: "test-tok"})
	rec4 := httptest.NewRecorder()
	srv.handler.ServeHTTP(rec4, req4)
	if rec4.Code != http.StatusOK || cfgMgr.Get().HasAuthPass {
		t.Fatalf("expected disabling auth to clear password, code=%d hasAuthPass=%v", rec4.Code, cfgMgr.Get().HasAuthPass)
	}

	req5 := httptest.NewRequest(http.MethodPost, "/api/settings", bytes.NewReader([]byte(`{"authEnabled":true}`)))
	req5.RemoteAddr = "127.0.0.1:12345"
	req5.Header.Set("X-ConfigStudio-Web", "1")
	req5.AddCookie(&http.Cookie{Name: "cs_session", Value: "test-tok"})
	rec5 := httptest.NewRecorder()
	srv.handler.ServeHTTP(rec5, req5)
	if rec5.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 re-enabling auth without password, got %d", rec5.Code)
	}
}

func TestResetBrandingIcon(t *testing.T) {
	cfgMgr, err := config.NewManager(t.TempDir())
	if err != nil {
		t.Fatalf("NewManager failed: %v", err)
	}
	if err := cfgMgr.SaveIcon(bytes.NewReader([]byte("<svg/>")), "logo.svg"); err != nil {
		t.Fatalf("SaveIcon failed: %v", err)
	}
	if !cfgMgr.Get().HasCustomIcon {
		t.Fatal("expected HasCustomIcon=true after SaveIcon")
	}

	srv := NewServer(Config{}, cfgMgr, nil, nil, nil, nil, nil)
	req := httptest.NewRequest(http.MethodDelete, "/api/branding/icon", nil)
	req.RemoteAddr = "127.0.0.1:12345"
	req.Header.Set("X-ConfigStudio-Web", "1")
	rec := httptest.NewRecorder()
	srv.handler.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("DELETE /api/branding/icon expected 200, got %d: %s", rec.Code, rec.Body.String())
	}
	if cfgMgr.Get().HasCustomIcon {
		t.Fatal("expected HasCustomIcon=false after DELETE /api/branding/icon")
	}
}
