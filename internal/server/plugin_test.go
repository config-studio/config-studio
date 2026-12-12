package server

import (
	"archive/zip"
	"bytes"
	"encoding/json"
	"fmt"
	"mime/multipart"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"config-studio/internal/audit"
	"config-studio/internal/config"
	appfs "config-studio/internal/fs"
	"config-studio/internal/plugin"
	"config-studio/internal/secrets"
)

func makeTestPluginZip(id, name, author string, permissions []string) []byte {
	buf := new(bytes.Buffer)
	zw := zip.NewWriter(buf)

	permsJSON, _ := json.Marshal(permissions)
	manifest := `{
		"id": "` + id + `",
		"name": "` + name + `",
		"version": "1.0.0",
		"author": "` + author + `",
		"entry": "main.js",
		"permissions": ` + string(permsJSON) + `
	}`

	w, _ := zw.Create("plugin.json")
	_, _ = w.Write([]byte(manifest))

	w2, _ := zw.Create("main.js")
	_, _ = w2.Write([]byte("console.log('test');"))

	_ = zw.Close()
	return buf.Bytes()
}

func TestServerPluginInspectAndConfirm(t *testing.T) {
	tmpDir, err := os.MkdirTemp("", "cs-server-plugin-test-*")
	if err != nil {
		t.Fatalf("failed to create temp dir: %v", err)
	}
	defer os.RemoveAll(tmpDir)

	cfgMgr, err := config.NewManager(tmpDir)
	if err != nil {
		t.Fatalf("failed to create config manager: %v", err)
	}

	workDir, err := os.MkdirTemp("", "cs-workdir-*")
	if err != nil {
		t.Fatalf("failed to create work dir: %v", err)
	}
	defer os.RemoveAll(workDir)

	fsSvc, err := appfs.NewService(workDir)
	if err != nil {
		t.Fatalf("failed to create fs service: %v", err)
	}

	runner := plugin.NewRunner()
	defer runner.Shutdown()

	pMgr, err := plugin.NewManager(tmpDir, runner)
	if err != nil {
		t.Fatalf("failed to create plugin manager: %v", err)
	}

	auditLogger, err := audit.NewLogger(tmpDir)
	if err != nil {
		t.Fatalf("failed to create audit logger: %v", err)
	}
	defer auditLogger.Close()

	secMgr, err := secrets.NewManager(tmpDir)
	if err != nil {
		t.Fatalf("failed to create secrets manager: %v", err)
	}

	srv := NewServer(Config{}, cfgMgr, fsSvc, pMgr, runner, auditLogger, secMgr)

	// 1. Inspect Upload
	zipBytes := makeTestPluginZip("ui-only-plugin", "UI Only Plugin", "Community", []string{"ui.panels"})
	body := new(bytes.Buffer)
	writer := multipart.NewWriter(body)
	part, _ := writer.CreateFormFile("plugin", "plugin.zip")
	_, _ = part.Write(zipBytes)
	_ = writer.Close()

	reqInspect := httptest.NewRequest("POST", "/api/plugins/inspect/upload", body)
	reqInspect.Header.Set("Content-Type", writer.FormDataContentType())
	reqInspect.Header.Set("X-ConfigStudio-Web", "1")
	recInspect := httptest.NewRecorder()
	srv.ServeHTTP(recInspect, reqInspect)

	if recInspect.Code != http.StatusOK {
		t.Fatalf("expected 200 on inspect, got %d: %s", recInspect.Code, recInspect.Body.String())
	}

	var inspectResp struct {
		Status  string                `json:"status"`
		Pending plugin.PendingInstall `json:"pending"`
	}
	if err := json.Unmarshal(recInspect.Body.Bytes(), &inspectResp); err != nil {
		t.Fatalf("failed to parse inspect response: %v", err)
	}

	if inspectResp.Pending.TempKey == "" {
		t.Fatalf("expected non-empty tempKey")
	}
	if inspectResp.Pending.Manifest.ID != "ui-only-plugin" {
		t.Fatalf("expected id 'ui-only-plugin', got %s", inspectResp.Pending.Manifest.ID)
	}

	// 2. Confirm Install
	confirmBody, _ := json.Marshal(map[string]string{"tempKey": inspectResp.Pending.TempKey})
	reqConfirm := httptest.NewRequest("POST", "/api/plugins/install/confirm", bytes.NewReader(confirmBody))
	reqConfirm.Header.Set("X-ConfigStudio-Web", "1")
	recConfirm := httptest.NewRecorder()
	srv.ServeHTTP(recConfirm, reqConfirm)

	if recConfirm.Code != http.StatusOK {
		t.Fatalf("expected 200 on confirm, got %d: %s", recConfirm.Code, recConfirm.Body.String())
	}

	// 3. Verify Capability Enforcement: ui-only-plugin lacks 'shell.exec'
	execBody, _ := json.Marshal(map[string]any{
		"pluginId": "ui-only-plugin",
		"command":  "echo",
		"args":     []string{"hello"},
	})
	reqExec := httptest.NewRequest("POST", "/api/plugins/exec", bytes.NewReader(execBody))
	reqExec.Header.Set("X-ConfigStudio-Web", "1")
	recExec := httptest.NewRecorder()
	srv.ServeHTTP(recExec, reqExec)

	if recExec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 Forbidden for plugin without shell.exec capability, got %d: %s", recExec.Code, recExec.Body.String())
	}

	// 4. Verify Bypass Protection: empty or "core" plugin ID is rejected when unrestricted mode is false
	coreExecBody, _ := json.Marshal(map[string]any{
		"pluginId": "core",
		"command":  "echo",
		"args":     []string{"bypass"},
	})
	reqCore := httptest.NewRequest("POST", "/api/plugins/exec", bytes.NewReader(coreExecBody))
	reqCore.Header.Set("X-ConfigStudio-Web", "1")
	recCore := httptest.NewRecorder()
	srv.ServeHTTP(recCore, reqCore)
	if recCore.Code != http.StatusForbidden {
		t.Fatalf("expected 403 Forbidden when attempting 'core' plugin bypass, got %d", recCore.Code)
	}

	emptyExecBody, _ := json.Marshal(map[string]any{
		"pluginId": "",
		"command":  "echo",
		"args":     []string{"bypass"},
	})
	reqEmpty := httptest.NewRequest("POST", "/api/plugins/exec", bytes.NewReader(emptyExecBody))
	reqEmpty.Header.Set("X-ConfigStudio-Web", "1")
	recEmpty := httptest.NewRecorder()
	srv.ServeHTTP(recEmpty, reqEmpty)
	if recEmpty.Code != http.StatusForbidden {
		t.Fatalf("expected 403 Forbidden when attempting empty plugin bypass, got %d", recEmpty.Code)
	}
}

func TestStartPluginProcess_CoreBypassForbidden(t *testing.T) {
	tempDir := t.TempDir()
	cfgMgr, err := config.NewManager(tempDir)
	if err != nil {
		t.Fatalf("failed to create config manager: %v", err)
	}
	fsSvc, _ := appfs.NewService(tempDir)
	runner := plugin.NewRunner()
	pluginMgr, _ := plugin.NewManager(tempDir, runner)
	srv := NewServer(Config{}, cfgMgr, fsSvc, pluginMgr, runner, nil, nil)

	// Mode is restricted by default. Attempting to start background process with "core" or "" must be 403.
	cases := []string{"core", ""}
	for _, pid := range cases {
		body, _ := json.Marshal(map[string]any{
			"pluginId": pid,
			"command":  "echo",
			"args":     []string{"background_bypass"},
		})
		req := httptest.NewRequest("POST", "/api/plugin-processes/start", bytes.NewReader(body))
		req.Header.Set("X-ConfigStudio-Web", "1")
		rec := httptest.NewRecorder()
		srv.ServeHTTP(rec, req)

		if rec.Code != http.StatusForbidden {
			t.Errorf("expected 403 Forbidden for pluginId %q, got %d: %s", pid, rec.Code, rec.Body.String())
		}
	}
}

func TestPluginProcessProxy_StaticServerAuthHeadersAndRootID(t *testing.T) {
	tmpDir := t.TempDir()
	workDir := t.TempDir()
	siteDir := filepath.Join(workDir, "site")
	if err := os.MkdirAll(filepath.Join(siteDir, "sub dir"), 0755); err != nil {
		t.Fatalf("mkdir failed: %v", err)
	}
	if err := os.WriteFile(filepath.Join(siteDir, "sub dir", "index(1).html"), []byte("<h1>Proxied OK</h1>"), 0644); err != nil {
		t.Fatalf("write html failed: %v", err)
	}

	cfgMgr, err := config.NewManager(tmpDir)
	if err != nil {
		t.Fatalf("config manager failed: %v", err)
	}
	// Enable auth and disable external API to prove iframe proxy works via ProxyToken alone
	sCfg := cfgMgr.Get()
	sCfg.AuthEnabled = true
	sCfg.ApiEnabled = false
	if err := cfgMgr.Update(sCfg); err != nil {
		t.Fatalf("config update failed: %v", err)
	}

	fsSvc, err := appfs.NewService(workDir)
	if err != nil {
		t.Fatalf("fs service failed: %v", err)
	}
	if err := fsSvc.Workspaces.Add(appfs.WorkspaceRoot{
		ID:   "ws-site",
		Name: "Site",
		Path: siteDir,
	}); err != nil {
		t.Fatalf("add workspace failed: %v", err)
	}

	runner := plugin.NewRunner()
	defer runner.Shutdown()
	pMgr, err := plugin.NewManager(tmpDir, runner)
	if err != nil {
		t.Fatalf("plugin manager failed: %v", err)
	}

	// Install web-devkit test plugin with network.bind permission
	pluginDir := filepath.Join(tmpDir, "plugins", "web-devkit")
	if err := os.MkdirAll(pluginDir, 0755); err != nil {
		t.Fatalf("mkdir plugin failed: %v", err)
	}
	manifest := `{"id":"web-devkit","name":"Web DevKit","version":"1.5.4","entry":"main.js","permissions":["ui.panels","network.bind"]}`
	if err := os.WriteFile(filepath.Join(pluginDir, "plugin.json"), []byte(manifest), 0644); err != nil {
		t.Fatalf("write manifest failed: %v", err)
	}
	if err := os.WriteFile(filepath.Join(pluginDir, "main.js"), []byte(""), 0644); err != nil {
		t.Fatalf("write entry failed: %v", err)
	}
	_ = pMgr

	// Create authenticated session for starting the process
	srv := NewServer(Config{AuthUser: "admin", AuthPass: "secret"}, cfgMgr, fsSvc, pMgr, runner, nil, nil)

	// Path traversal via rootId + ../ must be rejected with 400
	travBody, _ := json.Marshal(map[string]any{
		"pluginId": "web-devkit",
		"mode":     "static",
		"rootId":   "ws-site",
		"cwd":      "../escape",
	})
	travReq := httptest.NewRequest("POST", "/api/plugin-processes/start", bytes.NewReader(travBody))
	travReq.Header.Set("X-ConfigStudio-Web", "1")
	travReq.SetBasicAuth("admin", "secret")
	travRec := httptest.NewRecorder()
	srv.ServeHTTP(travRec, travReq)
	if travRec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 Bad Request for rootId path traversal, got %d: %s", travRec.Code, travRec.Body.String())
	}

	// Start built-in static server with rootId
	startBody, _ := json.Marshal(map[string]any{
		"pluginId": "web-devkit",
		"mode":     "static",
		"rootId":   "ws-site",
		"port":     0,
		"autoPort": true,
	})
	startReq := httptest.NewRequest("POST", "/api/plugin-processes/start", bytes.NewReader(startBody))
	startReq.Header.Set("X-ConfigStudio-Web", "1")
	startReq.SetBasicAuth("admin", "secret")
	startRec := httptest.NewRecorder()
	srv.ServeHTTP(startRec, startReq)
	if startRec.Code != http.StatusOK {
		t.Fatalf("expected 200 OK starting static server, got %d: %s", startRec.Code, startRec.Body.String())
	}

	var proc plugin.ProcessInfo
	if err := json.Unmarshal(startRec.Body.Bytes(), &proc); err != nil {
		t.Fatalf("decode ProcessInfo failed: %v", err)
	}
	if proc.Cwd != siteDir || proc.ProxyURL == "" || proc.ProxyToken == "" {
		t.Fatalf("unexpected static ProcessInfo: %+v", proc)
	}

	// Unauthenticated iframe-like request (no Cookie, no BasicAuth, no X-ConfigStudio-Web) MUST succeed via valid ProxyToken
	targetPath := proc.ProxyURL + "sub%20dir/index(1).html"
	proxyReq := httptest.NewRequest("GET", targetPath, nil)
	proxyReq.RemoteAddr = "203.0.113.10:12345"
	proxyRec := httptest.NewRecorder()
	srv.ServeHTTP(proxyRec, proxyReq)
	if proxyRec.Code != http.StatusOK || proxyRec.Body.String() != "<h1>Proxied OK</h1>" {
		t.Fatalf("expected 200 OK through proxy without auth, got %d: %s", proxyRec.Code, proxyRec.Body.String())
	}

	// Without trailing slash -> 301 redirect with trailing slash
	noSlashPath := strings.TrimSuffix(proc.ProxyURL, "/")
	noSlashReq := httptest.NewRequest("GET", noSlashPath, nil)
	noSlashRec := httptest.NewRecorder()
	srv.ServeHTTP(noSlashRec, noSlashReq)
	if noSlashRec.Code != http.StatusMovedPermanently || noSlashRec.Header().Get("Location") != proc.ProxyURL {
		t.Fatalf("expected 301 redirect to %q, got %d loc=%q", proc.ProxyURL, noSlashRec.Code, noSlashRec.Header().Get("Location"))
	}

	// Invalid token -> 403 Forbidden
	badTokenReq := httptest.NewRequest("GET", fmt.Sprintf("/api/plugin-processes/%s/p/wrongtoken/", proc.ID), nil)
	badTokenRec := httptest.NewRecorder()
	srv.ServeHTTP(badTokenRec, badTokenReq)
	if badTokenRec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 Forbidden for wrong token, got %d", badTokenRec.Code)
	}

	// Stop process -> subsequent proxy request returns 404
	if err := runner.StopProcess(proc.ID); err != nil {
		t.Fatalf("StopProcess failed: %v", err)
	}
	stoppedReq := httptest.NewRequest("GET", targetPath, nil)
	stoppedRec := httptest.NewRecorder()
	srv.ServeHTTP(stoppedRec, stoppedReq)
	if stoppedRec.Code != http.StatusNotFound {
		t.Fatalf("expected 404 Not Found after process stop, got %d", stoppedRec.Code)
	}
}

func TestPluginProcessProxy_RewritesLocationStripsFrameAndSecrets(t *testing.T) {
	probeLn, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatalf("listen probe port failed: %v", err)
	}
	port := probeLn.Addr().(*net.TCPAddr).Port
	_ = probeLn.Close()

	tmpDir := t.TempDir()
	cfgMgr, _ := config.NewManager(tmpDir)
	fsSvc, _ := appfs.NewService(tmpDir)
	runner := plugin.NewRunner()
	defer runner.Shutdown()
	pMgr, _ := plugin.NewManager(tmpDir, runner)

	proc, err := runner.StartProcessWithOptions(plugin.StartProcessOptions{
		PluginID: "web-devkit",
		Mode:     "process",
		Command:  "sh",
		Args:     []string{"-c", "sleep 2"},
		Port:     port,
	})
	if err != nil {
		t.Fatalf("StartProcessWithOptions failed: %v", err)
	}

	var seenCookie, seenAuth, seenAPIKey, seenWebHeader string
	upstreamLn, err := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", proc.Port))
	if err != nil {
		t.Fatalf("listen upstream port %d failed: %v", proc.Port, err)
	}
	upstream := &httptest.Server{
		Listener: upstreamLn,
		Config: &http.Server{
			Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				seenCookie = r.Header.Get("Cookie")
				seenAuth = r.Header.Get("Authorization")
				seenAPIKey = r.Header.Get("X-API-Key")
				seenWebHeader = r.Header.Get("X-ConfigStudio-Web")
				w.Header().Set("X-Frame-Options", "DENY")
				w.Header().Set("Location", "/next/")
				w.WriteHeader(http.StatusFound)
			}),
		},
	}
	upstream.Start()
	defer upstream.Close()

	srv := NewServer(Config{}, cfgMgr, fsSvc, pMgr, runner, nil, nil)
	req := httptest.NewRequest("GET", proc.ProxyURL+"redirect-me", nil)
	req.Header.Set("Cookie", "cs_session=secret-session")
	req.Header.Set("Authorization", "Bearer top-secret")
	req.Header.Set("X-API-Key", "api-key-secret")
	req.Header.Set("X-ConfigStudio-Web", "1")
	rec := httptest.NewRecorder()
	srv.ServeHTTP(rec, req)

	if rec.Code != http.StatusFound {
		t.Fatalf("expected 302 Found from upstream, got %d: %s", rec.Code, rec.Body.String())
	}
	if rec.Header().Get("X-Frame-Options") != "" {
		t.Fatalf("expected X-Frame-Options to be stripped, got %q", rec.Header().Get("X-Frame-Options"))
	}
	expectedLoc := proc.ProxyURL + "next/"
	if gotLoc := rec.Header().Get("Location"); gotLoc != expectedLoc {
		t.Fatalf("expected rewritten Location %q, got %q", expectedLoc, gotLoc)
	}
	if seenCookie != "" || seenAuth != "" || seenAPIKey != "" || seenWebHeader != "" {
		t.Fatalf("expected sensitive headers stripped, got cookie=%q auth=%q apikey=%q web=%q", seenCookie, seenAuth, seenAPIKey, seenWebHeader)
	}
}
