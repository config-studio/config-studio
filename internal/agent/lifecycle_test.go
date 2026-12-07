package agent

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"runtime"
	"sync/atomic"
	"testing"
	"time"
)

func newTestAgentServer(t *testing.T) (*Server, string) {
	t.Helper()
	secret := "JBSWY3DPEHPK3PXP"
	cfg := DefaultConfig(filepath.Join(t.TempDir(), "agent.yaml"))
	cfg.Master = MasterAuth{
		KeyID:  "cs_master",
		Secret: secret,
	}
	cfg.ScopedTokens = []ScopedToken{
		{
			ID:        "ro_1",
			Token:     "cs_ro_token_123",
			Topics:    []string{"health", "metrics"},
			CreatedAt: time.Now().Format(time.RFC3339),
		},
	}
	return NewServer(cfg, "2.3.27"), secret
}

func scopedHeaders(token string) http.Header {
	h := make(http.Header)
	h.Set("Authorization", "Bearer "+token)
	return h
}

func authHeaders(keyID, secret string) http.Header {
	otp, _ := GenerateTOTP(secret, time.Now(), 6)
	h := make(http.Header)
	h.Set("Authorization", fmt.Sprintf("Bearer %s:%s", keyID, otp))
	h.Set("X-Nonce", fmt.Sprintf("%d-test", time.Now().UnixNano()))
	return h
}

func TestStatusIncludesOSArchAndCapabilities(t *testing.T) {
	srv, secret := newTestAgentServer(t)
	mux := http.NewServeMux()
	srv.registerRoutes(mux)

	req := httptest.NewRequest(http.MethodGet, "/api/status", nil)
	req.Header = authHeaders("cs_master", secret)
	w := httptest.NewRecorder()
	mux.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", w.Code, w.Body.String())
	}
	var resp struct {
		OS           string   `json:"os"`
		Arch         string   `json:"arch"`
		Capabilities []string `json:"capabilities"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("unmarshal failed: %v", err)
	}
	if resp.OS != runtime.GOOS || resp.Arch != runtime.GOARCH {
		t.Fatalf("expected %s/%s, got %s/%s", runtime.GOOS, runtime.GOARCH, resp.OS, resp.Arch)
	}
	if len(resp.Capabilities) < 2 || resp.Capabilities[0] != "upgrade" || resp.Capabilities[1] != "uninstall" {
		t.Fatalf("unexpected capabilities: %+v", resp.Capabilities)
	}
}

func TestAgentUpgradeEndpoint(t *testing.T) {
	srv, secret := newTestAgentServer(t)
	exePath := filepath.Join(t.TempDir(), "config-studio-agent")
	if err := os.WriteFile(exePath, []byte("\x7fELF-old"), 0755); err != nil {
		t.Fatalf("write dummy exe: %v", err)
	}
	srv.exePathOverride = exePath
	var restarted atomic.Bool
	srv.restartHook = func(p string) error {
		restarted.Store(true)
		return nil
	}

	mux := http.NewServeMux()
	srv.registerRoutes(mux)

	validPayload := append([]byte{0x7f, 'E', 'L', 'F'}, []byte("-new-binary-content")...)
	sum := sha256.Sum256(validPayload)
	validSHA := hex.EncodeToString(sum[:])

	// 1. Rejects non-master / read-only token with 403
	roReq := httptest.NewRequest(http.MethodPost, "/api/agent/upgrade", bytes.NewReader(validPayload))
	roReq.Header = scopedHeaders("cs_ro_token_123")
	roReq.Header.Set("X-SHA256", validSHA)
	roW := httptest.NewRecorder()
	mux.ServeHTTP(roW, roReq)
	if roW.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for read-only token, got %d: %s", roW.Code, roW.Body.String())
	}

	// 2. Rejects SHA mismatch with 400
	badSHAReq := httptest.NewRequest(http.MethodPost, "/api/agent/upgrade", bytes.NewReader(validPayload))
	badSHAReq.Header = authHeaders("cs_master", secret)
	badSHAReq.Header.Set("X-SHA256", "0000000000000000000000000000000000000000000000000000000000000000")
	badSHAW := httptest.NewRecorder()
	mux.ServeHTTP(badSHAW, badSHAReq)
	if badSHAW.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 on sha mismatch, got %d", badSHAW.Code)
	}

	// 3. Rejects non-ELF payload on Linux with 400
	if runtime.GOOS == "linux" {
		junk := []byte("not-an-elf-binary")
		junkSum := sha256.Sum256(junk)
		junkReq := httptest.NewRequest(http.MethodPost, "/api/agent/upgrade", bytes.NewReader(junk))
		junkReq.Header = authHeaders("cs_master", secret)
		junkReq.Header.Set("X-SHA256", hex.EncodeToString(junkSum[:]))
		junkW := httptest.NewRecorder()
		mux.ServeHTTP(junkW, junkReq)
		if junkW.Code != http.StatusBadRequest {
			t.Fatalf("expected 400 on non-ELF binary, got %d", junkW.Code)
		}
	}

	// 4. Valid Master RW upgrade replaces binary and triggers restartHook
	okReq := httptest.NewRequest(http.MethodPost, "/api/agent/upgrade", bytes.NewReader(validPayload))
	okReq.Header = authHeaders("cs_master", secret)
	okReq.Header.Set("X-SHA256", validSHA)
	okW := httptest.NewRecorder()
	mux.ServeHTTP(okW, okReq)
	if okW.Code != http.StatusOK {
		t.Fatalf("expected 200 on valid upgrade, got %d: %s", okW.Code, okW.Body.String())
	}

	gotBytes, err := os.ReadFile(exePath)
	if err != nil || !bytes.Equal(gotBytes, validPayload) {
		t.Fatalf("binary was not replaced: err=%v len=%d", err, len(gotBytes))
	}
	time.Sleep(400 * time.Millisecond)
	if !restarted.Load() {
		t.Fatalf("expected restartHook to be invoked")
	}
}

func TestAgentUninstallEndpoint(t *testing.T) {
	srv, secret := newTestAgentServer(t)
	var called atomic.Bool
	var gotRemoveCfg atomic.Bool
	srv.uninstallHook = func(removeConfig bool) error {
		gotRemoveCfg.Store(removeConfig)
		called.Store(true)
		return nil
	}

	mux := http.NewServeMux()
	srv.registerRoutes(mux)

	// 1. Rejects read-only token
	roReq := httptest.NewRequest(http.MethodPost, "/api/agent/uninstall", bytes.NewBufferString(`{"removeConfig":true}`))
	roReq.Header = scopedHeaders("cs_ro_token_123")
	roW := httptest.NewRecorder()
	mux.ServeHTTP(roW, roReq)
	if roW.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for read-only token, got %d", roW.Code)
	}

	// 2. Master RW succeeds
	okReq := httptest.NewRequest(http.MethodPost, "/api/agent/uninstall", bytes.NewBufferString(`{"removeConfig":true}`))
	okReq.Header = authHeaders("cs_master", secret)
	okW := httptest.NewRecorder()
	mux.ServeHTTP(okW, okReq)
	if okW.Code != http.StatusOK {
		t.Fatalf("expected 200 on uninstall, got %d: %s", okW.Code, okW.Body.String())
	}

	time.Sleep(400 * time.Millisecond)
	if !called.Load() || !gotRemoveCfg.Load() {
		t.Fatalf("expected uninstallHook(true) to be called")
	}
}
