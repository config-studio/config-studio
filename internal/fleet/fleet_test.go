package fleet

import (
	"context"
	"errors"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

type mockHTTPDoer struct {
	fn func(req *http.Request) (*http.Response, error)
}

func (m *mockHTTPDoer) Do(req *http.Request) (*http.Response, error) {
	return m.fn(req)
}

func TestPingWithMockHTTPDoer(t *testing.T) {
	tmp := t.TempDir()
	calledURL := ""
	client := &mockHTTPDoer{
		fn: func(req *http.Request) (*http.Response, error) {
			calledURL = req.URL.String()
			return &http.Response{
				StatusCode: http.StatusOK,
				Body:       io.NopCloser(strings.NewReader("ok")),
			}, nil
		},
	}

	mgr, err := NewManagerWithClient(tmp, client)
	if err != nil {
		t.Fatalf("NewManagerWithClient failed: %v", err)
	}

	node := ServerNode{
		ID:   "agent-1",
		Name: "Agent 1",
		Connection: ConnectionConfig{
			Agent: &AgentConnectionConfig{
				Enabled: true,
				URL:     "https://agent.example.local:9443",
			},
		},
	}
	if err := mgr.AddOrUpdateServer(node); err != nil {
		t.Fatalf("AddOrUpdateServer failed: %v", err)
	}

	res := mgr.Ping(context.Background(), "agent-1")
	if res.Status != "online" || res.Protocol != "agent" {
		t.Fatalf("expected online via agent, got %+v", res)
	}
	if calledURL != "https://agent.example.local:9443/health" {
		t.Fatalf("unexpected health URL: %s", calledURL)
	}

	// Simulate unreachable agent
	client.fn = func(req *http.Request) (*http.Response, error) {
		return nil, errors.New("connection refused")
	}
	resOffline := mgr.Ping(context.Background(), "agent-1")
	if resOffline.Status != "offline" {
		t.Fatalf("expected offline status, got %+v", resOffline)
	}
}

func TestSaveLockedPreservesAgentURL(t *testing.T) {
	tmp := t.TempDir()
	mgr, err := NewManager(tmp)
	if err != nil {
		t.Fatalf("NewManager failed: %v", err)
	}
	mgr.SetHostResolver(func(ref string) (*HostInfo, error) {
		if ref == "core-ssh-1" {
			return &HostInfo{ID: "core-ssh-1", Host: "192.168.0.10", Port: 22, User: "root"}, nil
		}
		return nil, nil
	})

	// 1. Agent-only node (SSHHostRef == "") must persist URL across reload
	agentOnly := ServerNode{
		ID:   "ubuntu-agent",
		Name: "Ubuntu Agent",
		Connection: ConnectionConfig{
			Agent: &AgentConnectionConfig{
				Enabled: true,
				URL:     "http://192.168.0.234:8085",
				Port:    8085,
				Roots:   []string{"/etc", "/opt"},
			},
		},
	}
	if err := mgr.AddOrUpdateServer(agentOnly); err != nil {
		t.Fatalf("AddOrUpdateServer agentOnly failed: %v", err)
	}

	// 2. Hybrid node with default SSH-matching URL omits redundant URL in YAML, restores on read
	hybridDefault := ServerNode{
		ID:         "hybrid-default",
		Name:       "Hybrid Default",
		SSHHostRef: "core-ssh-1",
		Connection: ConnectionConfig{
			Agent: &AgentConnectionConfig{
				Enabled: true,
				URL:     "http://192.168.0.10:8085",
				Port:    8085,
			},
		},
	}
	if err := mgr.AddOrUpdateServer(hybridDefault); err != nil {
		t.Fatalf("AddOrUpdateServer hybridDefault failed: %v", err)
	}

	// 3. Hybrid node with custom agent URL preserves custom URL in YAML and on read
	hybridCustom := ServerNode{
		ID:         "hybrid-custom",
		Name:       "Hybrid Custom",
		SSHHostRef: "core-ssh-1",
		Connection: ConnectionConfig{
			Agent: &AgentConnectionConfig{
				Enabled: true,
				URL:     "http://10.20.30.40:8085",
				Port:    8085,
			},
		},
	}
	if err := mgr.AddOrUpdateServer(hybridCustom); err != nil {
		t.Fatalf("AddOrUpdateServer hybridCustom failed: %v", err)
	}

	rawYAML, err := os.ReadFile(filepath.Join(tmp, "servers.yaml"))
	if err != nil {
		t.Fatalf("ReadFile servers.yaml failed: %v", err)
	}
	yamlStr := string(rawYAML)
	if !strings.Contains(yamlStr, "host: 192.168.0.234") || strings.Contains(yamlStr, "http://192.168.0.234:8085") {
		t.Fatalf("expected agent-only HTTP node to persist clean host without redundant url, got:\n%s", yamlStr)
	}
	if !strings.Contains(yamlStr, "host: 10.20.30.40") || strings.Contains(yamlStr, "http://10.20.30.40:8085") {
		t.Fatalf("expected hybrid custom HTTP node to persist clean host without redundant url, got:\n%s", yamlStr)
	}
	if strings.Contains(yamlStr, "http://192.168.0.10:8085") {
		t.Fatalf("expected hybrid default URL to be omitted in servers.yaml, got:\n%s", yamlStr)
	}

	// 4. Agent-only HTTPS node must preserve explicit url in YAML
	httpsNode := ServerNode{
		ID:   "https-agent",
		Name: "HTTPS Agent",
		Connection: ConnectionConfig{
			Agent: &AgentConnectionConfig{
				Enabled: true,
				URL:     "https://agent.example.com:8443",
				Port:    8443,
			},
		},
	}
	if err := mgr.AddOrUpdateServer(httpsNode); err != nil {
		t.Fatalf("AddOrUpdateServer httpsNode failed: %v", err)
	}
	rawYAML2, _ := os.ReadFile(filepath.Join(tmp, "servers.yaml"))
	if !strings.Contains(string(rawYAML2), "https://agent.example.com:8443") {
		t.Fatalf("expected HTTPS agent URL to be preserved in servers.yaml, got:\n%s", string(rawYAML2))
	}

	// Reload from disk with a fresh manager
	mgr2, err := NewManager(tmp)
	if err != nil {
		t.Fatalf("reload NewManager failed: %v", err)
	}
	mgr2.SetHostResolver(func(ref string) (*HostInfo, error) {
		if ref == "core-ssh-1" {
			return &HostInfo{ID: "core-ssh-1", Host: "192.168.0.10", Port: 22, User: "root"}, nil
		}
		return nil, nil
	})

	s1, err := mgr2.GetServer("ubuntu-agent")
	if err != nil || s1 == nil || s1.Connection.Agent == nil ||
		s1.Connection.Agent.Host != "192.168.0.234" ||
		s1.Connection.Agent.URL != "http://192.168.0.234:8085" ||
		s1.Connection.SSH != nil || s1.Host != "" {
		t.Fatalf("reloaded agent-only mismatch: err=%v node=%+v", err, s1)
	}
	s2, err := mgr2.GetServer("hybrid-default")
	if err != nil || s2 == nil || s2.Connection.Agent == nil || s2.Connection.Agent.URL != "http://192.168.0.10:8085" {
		t.Fatalf("reloaded hybrid-default URL mismatch: err=%v node=%+v", err, s2)
	}
	s3, err := mgr2.GetServer("hybrid-custom")
	if err != nil || s3 == nil || s3.Connection.Agent == nil ||
		s3.Connection.Agent.Host != "10.20.30.40" ||
		s3.Connection.Agent.URL != "http://10.20.30.40:8085" {
		t.Fatalf("reloaded hybrid-custom URL mismatch: err=%v node=%+v", err, s3)
	}
	s4, err := mgr2.GetServer("https-agent")
	if err != nil || s4 == nil || s4.Connection.Agent == nil || s4.Connection.Agent.URL != "https://agent.example.com:8443" {
		t.Fatalf("reloaded https-agent URL mismatch: err=%v node=%+v", err, s4)
	}
}
