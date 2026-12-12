package plugin

import (
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestRunner_StartStaticServerAndAutoPort(t *testing.T) {
	dir := t.TempDir()
	indexPath := filepath.Join(dir, "index.html")
	if err := os.WriteFile(indexPath, []byte("<h1>Hello Static</h1>"), 0644); err != nil {
		t.Fatalf("failed to write test index.html: %v", err)
	}

	// Occupy a loopback port so autoPort must pick the next free port
	occupiedLn, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatalf("failed to bind occupied port: %v", err)
	}
	defer occupiedLn.Close()
	occupiedPort := occupiedLn.Addr().(*net.TCPAddr).Port

	r := NewRunner()
	defer r.Shutdown()

	// Without autoPort, bound port must fail
	if _, err := r.StartProcessWithOptions(StartProcessOptions{
		PluginID: "web-devkit",
		Mode:     "static",
		Cwd:      dir,
		Port:     occupiedPort,
		AutoPort: false,
	}); err == nil {
		t.Fatalf("expected error when port %d is occupied and AutoPort=false", occupiedPort)
	}

	// With autoPort=true, must pick a free port automatically
	info, err := r.StartProcessWithOptions(StartProcessOptions{
		PluginID: "web-devkit",
		Mode:     "static",
		Cwd:      dir,
		Port:     occupiedPort,
		AutoPort: true,
	})
	if err != nil {
		t.Fatalf("expected static server with AutoPort=true to succeed, got: %v", err)
	}
	if info.Port == occupiedPort || info.Port <= 0 {
		t.Fatalf("expected new free port, got %d (occupied was %d)", info.Port, occupiedPort)
	}
	if info.Mode != "static" || info.Command != "__builtin_static__" || info.Pid != 0 {
		t.Fatalf("unexpected static ProcessInfo: %+v", info)
	}
	if info.ProxyToken == "" || !strings.HasPrefix(info.ProxyURL, "/api/plugin-processes/"+info.ID+"/p/") {
		t.Fatalf("expected populated ProxyToken and ProxyURL, got %+v", info)
	}

	resp, err := http.Get(fmt.Sprintf("http://127.0.0.1:%d/index.html", info.Port))
	if err != nil {
		t.Fatalf("GET static server failed: %v", err)
	}
	body, _ := io.ReadAll(resp.Body)
	resp.Body.Close()

	if resp.StatusCode != http.StatusOK || string(body) != "<h1>Hello Static</h1>" {
		t.Fatalf("unexpected static response: %d %q", resp.StatusCode, string(body))
	}
	if cc := resp.Header.Get("Cache-Control"); !strings.Contains(cc, "no-store") {
		t.Fatalf("expected Cache-Control no-store, got %q", cc)
	}

	if err := r.StopProcess(info.ID); err != nil {
		t.Fatalf("StopProcess failed: %v", err)
	}
	if _, ok := r.GetProcess(info.ID); ok {
		t.Fatalf("expected stopped process %s to be removed", info.ID)
	}
}

func TestRunner_StartProcessWaitReadyAndPlaceholder(t *testing.T) {
	r := NewRunner()
	defer r.Shutdown()

	// Premature exit should fail WaitReady with logs
	_, err := r.StartProcessWithOptions(StartProcessOptions{
		PluginID:  "web-devkit",
		Mode:      "process",
		Command:   "sh",
		Args:      []string{"-c", "echo early-fail-log && exit 1"},
		Port:      0,
		WaitReady: true,
	})
	if err == nil || !strings.Contains(err.Error(), "early-fail-log") {
		t.Fatalf("expected premature exit error with logs, got: %v", err)
	}

	// {port} placeholder substitution with AutoPort
	occupiedLn, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatalf("failed to bind occupied port: %v", err)
	}
	defer occupiedLn.Close()
	occupiedPort := occupiedLn.Addr().(*net.TCPAddr).Port

	info, err := r.StartProcessWithOptions(StartProcessOptions{
		PluginID: "web-devkit",
		Mode:     "process",
		Command:  "sh",
		Args:     []string{"-c", "echo port={port}; sleep 2"},
		Port:     occupiedPort,
		AutoPort: true,
	})
	if err != nil {
		t.Fatalf("expected StartProcessWithOptions with {port} to succeed, got: %v", err)
	}
	defer func() { _ = r.StopProcess(info.ID) }()

	if info.Port == occupiedPort || info.Port <= 0 {
		t.Fatalf("expected reassigned port != %d, got %d", occupiedPort, info.Port)
	}
	expectedArg := fmt.Sprintf("echo port=%d; sleep 2", info.Port)
	if len(info.Args) < 2 || info.Args[1] != expectedArg {
		t.Fatalf("expected {port} substituted in Args, got %+v", info.Args)
	}
}
