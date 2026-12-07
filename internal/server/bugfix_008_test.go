package server

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"net/url"
	"testing"

	"config-studio/internal/config"
	"config-studio/internal/fleet"
	appfs "config-studio/internal/fs"
)

func newTestServer008(t *testing.T) *Server {
	t.Helper()
	tmpDir := t.TempDir()
	cfgMgr, err := config.NewManager(tmpDir)
	if err != nil {
		t.Fatalf("config.NewManager failed: %v", err)
	}
	fsSvc, err := appfs.NewService(tmpDir)
	if err != nil {
		t.Fatalf("appfs.NewService failed: %v", err)
	}
	fleetMgr, err := fleet.NewManager(tmpDir)
	if err != nil {
		t.Fatalf("fleet.NewManager failed: %v", err)
	}
	return NewServer(Config{}, cfgMgr, fsSvc, nil, nil, nil, nil, fleetMgr)
}

func TestHandleProbeAgent(t *testing.T) {
	srv := newTestServer008(t)

	agentServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/api/status" {
			http.NotFound(w, r)
			return
		}
		if got := r.Header.Get("Authorization"); got != "Bearer cs_key:123456" {
			http.Error(w, "unauthorized", http.StatusUnauthorized)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"ok":true,"version":"2.3.24"}`))
	}))
	defer agentServer.Close()

	// 1. Valid probe succeeds and forwards Authorization
	body, _ := json.Marshal(map[string]any{
		"url":           agentServer.URL + "/some/ignored/path",
		"authorization": "Bearer cs_key:123456",
		"timeoutMs":     2000,
	})
	req := httptest.NewRequest(http.MethodPost, "/api/servers/probe-agent", bytes.NewReader(body))
	w := httptest.NewRecorder()
	srv.handleProbeAgent(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", w.Code, w.Body.String())
	}
	var resp struct {
		OK     bool           `json:"ok"`
		Status int            `json:"status"`
		Data   map[string]any `json:"data"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("unmarshal failed: %v", err)
	}
	if !resp.OK || resp.Status != 200 || resp.Data["version"] != "2.3.24" {
		t.Fatalf("unexpected probe response: %+v", resp)
	}

	// 2. Cloud metadata link-local IP is blocked with 403
	metaReq := httptest.NewRequest(http.MethodPost, "/api/servers/probe-agent",
		bytes.NewBufferString(`{"url":"http://169.254.169.254:8085"}`))
	metaW := httptest.NewRecorder()
	srv.handleProbeAgent(metaW, metaReq)
	if metaW.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for 169.254.169.254, got %d", metaW.Code)
	}

	// 3. Invalid scheme is rejected with 400
	badReq := httptest.NewRequest(http.MethodPost, "/api/servers/probe-agent",
		bytes.NewBufferString(`{"url":"file:///etc/passwd"}`))
	badW := httptest.NewRecorder()
	srv.handleProbeAgent(badW, badReq)
	if badW.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for file:// scheme, got %d", badW.Code)
	}
}

func TestSyncAgentRootsToWorkspacesAndLazyBackfill(t *testing.T) {
	srv := newTestServer008(t)

	payload := fleet.ServerNode{
		ID:   "ubuntu",
		Name: "Ubuntu Node",
		Connection: fleet.ConnectionConfig{
			Agent: &fleet.AgentConnectionConfig{
				Enabled: true,
				URL:     "http://192.168.0.10:8085/",
				Roots:   []string{"/etc/", "/opt"},
			},
		},
	}
	body, _ := json.Marshal(payload)

	// POST /api/servers creates workspaces /etc and /opt
	req := httptest.NewRequest(http.MethodPost, "/api/servers", bytes.NewReader(body))
	w := httptest.NewRecorder()
	srv.handleAddOrUpdateServer(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("handleAddOrUpdateServer failed: %d %s", w.Code, w.Body.String())
	}

	// Idempotent second POST does not duplicate
	req2 := httptest.NewRequest(http.MethodPost, "/api/servers", bytes.NewReader(body))
	w2 := httptest.NewRecorder()
	srv.handleAddOrUpdateServer(w2, req2)
	if w2.Code != http.StatusOK {
		t.Fatalf("second handleAddOrUpdateServer failed: %d", w2.Code)
	}

	roots := srv.fs.Workspaces.ListForServer("http://192.168.0.10:8085")
	if len(roots) != 2 {
		t.Fatalf("expected 2 workspaces for server, got %d: %+v", len(roots), roots)
	}
	if roots[0].Name != "etc" || roots[0].Path != "/etc" || roots[1].Name != "opt" || roots[1].Path != "/opt" {
		t.Fatalf("unexpected workspace entries: %+v", roots)
	}

	// Lazy backfill: add server directly to fleet manager without calling handleAddOrUpdateServer
	srv2 := newTestServer008(t)
	_ = srv2.fleet.AddOrUpdateServer(fleet.ServerNode{
		ID:   "debian",
		Name: "Debian",
		Connection: fleet.ConnectionConfig{
			Agent: &fleet.AgentConnectionConfig{
				Enabled: true,
				URL:     "http://10.0.0.50:8085",
				Roots:   []string{"/etc", "/"},
			},
		},
	})
	wsReq := httptest.NewRequest(http.MethodGet, "/api/workspaces?server="+url.QueryEscape("http://10.0.0.50:8085"), nil)
	wsW := httptest.NewRecorder()
	srv2.handleListWorkspaces(wsW, wsReq)
	if wsW.Code != http.StatusOK {
		t.Fatalf("handleListWorkspaces failed: %d %s", wsW.Code, wsW.Body.String())
	}
	var wsResp struct {
		Workspaces []appfs.WorkspaceRoot `json:"workspaces"`
	}
	if err := json.Unmarshal(wsW.Body.Bytes(), &wsResp); err != nil {
		t.Fatalf("unmarshal workspaces failed: %v", err)
	}
	if len(wsResp.Workspaces) != 2 {
		t.Fatalf("expected 2 backfilled workspaces, got %d: %+v", len(wsResp.Workspaces), wsResp.Workspaces)
	}
	if wsResp.Workspaces[0].Path != "/etc" || wsResp.Workspaces[1].Path != "/" || wsResp.Workspaces[1].Name != "Root (/)" {
		t.Fatalf("unexpected backfilled workspaces: %+v", wsResp.Workspaces)
	}
}

func TestRemoteProxyRootPathResolution(t *testing.T) {
	srv := newTestServer008(t)

	agentServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/api/fs/tree" {
			gotPath := r.URL.Query().Get("path")
			w.Header().Set("Content-Type", "application/json")
			_, _ = w.Write([]byte(`{"path":"` + gotPath + `","items":[{"name":"nginx","path":"/etc/nginx","isDir":true}]}`))
			return
		}
		http.NotFound(w, r)
	}))
	defer agentServer.Close()

	_ = srv.fleet.AddOrUpdateServer(fleet.ServerNode{
		ID:   "proxy-node",
		Name: "Proxy Node",
		Connection: fleet.ConnectionConfig{
			Agent: &fleet.AgentConnectionConfig{
				Enabled: true,
				URL:     agentServer.URL,
				Roots:   []string{"/etc", "/"},
			},
		},
	})
	srv.syncAgentRootsToWorkspaces(srv.fleet.ListServers()[1])

	// Test wsPath == "/"
	reqRoot := httptest.NewRequest(http.MethodGet, "/api/remote-proxy/api/fs/tree?root=proxy-node-root", nil)
	reqRoot.SetPathValue("path", "api/fs/tree")
	reqRoot.Header.Set("X-Remote-Target", agentServer.URL)
	wRoot := httptest.NewRecorder()
	srv.handleRemoteProxy(wRoot, reqRoot)
	if wRoot.Code != http.StatusOK {
		t.Fatalf("proxy root=/ failed: %d %s", wRoot.Code, wRoot.Body.String())
	}
	var rootTree struct {
		Path  string           `json:"path"`
		Items []map[string]any `json:"items"`
	}
	if err := json.Unmarshal(wRoot.Body.Bytes(), &rootTree); err != nil {
		t.Fatalf("unmarshal proxy root=/ failed: %v", err)
	}
	if rootTree.Path != "" || len(rootTree.Items) != 1 || rootTree.Items[0]["path"] != "etc/nginx" {
		t.Fatalf("unexpected root=/ tree response: %+v", rootTree)
	}

	// Test wsPath == "/etc"
	reqEtc := httptest.NewRequest(http.MethodGet, "/api/remote-proxy/api/fs/tree?root=proxy-node-etc", nil)
	reqEtc.SetPathValue("path", "api/fs/tree")
	reqEtc.Header.Set("X-Remote-Target", agentServer.URL)
	wEtc := httptest.NewRecorder()
	srv.handleRemoteProxy(wEtc, reqEtc)
	if wEtc.Code != http.StatusOK {
		t.Fatalf("proxy root=/etc failed: %d %s", wEtc.Code, wEtc.Body.String())
	}
	var etcTree struct {
		Path  string           `json:"path"`
		Items []map[string]any `json:"items"`
	}
	if err := json.Unmarshal(wEtc.Body.Bytes(), &etcTree); err != nil {
		t.Fatalf("unmarshal proxy root=/etc failed: %v", err)
	}
	if etcTree.Path != "" || len(etcTree.Items) != 1 || etcTree.Items[0]["path"] != "nginx" {
		t.Fatalf("unexpected root=/etc tree response: %+v", etcTree)
	}
}
