package fleet

import (
	"context"
	"errors"
	"io"
	"net/http"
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
