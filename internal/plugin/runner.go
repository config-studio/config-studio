package plugin

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"net"
	"net/http"
	"os"
	"os/exec"
	"strconv"
	"strings"
	"sync"
	"time"
)

type RunningProcess struct {
	Info       ProcessInfo
	Cmd        *exec.Cmd
	HTTPServer *http.Server
	Listener   net.Listener
	Cancel     context.CancelFunc
	LogBuffer  *RingBuffer
	ExitCh     chan struct{}
}

// RingBuffer keeps the last N bytes of output in memory
type RingBuffer struct {
	mu   sync.Mutex
	buf  []byte
	size int
}

func NewRingBuffer(size int) *RingBuffer {
	return &RingBuffer{size: size, buf: make([]byte, 0, size)}
}

func (r *RingBuffer) Write(p []byte) (n int, err error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.buf = append(r.buf, p...)
	if len(r.buf) > r.size {
		overflow := len(r.buf) - r.size
		r.buf = r.buf[overflow:]
	}
	return len(p), nil
}

func (r *RingBuffer) String() string {
	r.mu.Lock()
	defer r.mu.Unlock()
	return string(r.buf)
}

type Runner struct {
	mu        sync.RWMutex
	processes map[string]*RunningProcess
}

func NewRunner() *Runner {
	return &Runner{
		processes: make(map[string]*RunningProcess),
	}
}

// ExecCommand runs a single command synchronously with a 60-second timeout.
func (r *Runner) ExecCommand(ctx context.Context, req ExecRequest, unrestricted bool) (*ExecResponse, error) {
	if err := ValidateCommand(req.Command, req.Args, unrestricted, req.Confirmed); err != nil {
		if errors.Is(err, ErrConfirmationNeeded) {
			return &ExecResponse{
				RequiresConfirm: true,
				Warning:         err.Error(),
			}, nil
		}
		return &ExecResponse{
			ExitCode: 1,
			Error:    err.Error(),
		}, err
	}

	cmdCtx, cancel := context.WithTimeout(ctx, 60*time.Second)
	defer cancel()

	cmd := exec.CommandContext(cmdCtx, req.Command, req.Args...)
	if req.Cwd != "" {
		cmd.Dir = req.Cwd
	}

	var stdoutBuf, stderrBuf bytes.Buffer
	cmd.Stdout = &stdoutBuf
	cmd.Stderr = &stderrBuf

	start := time.Now()
	err := cmd.Run()
	duration := time.Since(start).Milliseconds()

	exitCode := 0
	if err != nil {
		if exitErr, ok := err.(*exec.ExitError); ok {
			exitCode = exitErr.ExitCode()
		} else {
			exitCode = 1
		}
	}

	return &ExecResponse{
		ExitCode:   exitCode,
		Stdout:     stdoutBuf.String(),
		Stderr:     stderrBuf.String(),
		DurationMs: duration,
	}, nil
}

// StartProcess starts a background process tracked by Runner.
func (r *Runner) StartProcess(pluginID, command string, args []string, cwd string, port int, unrestricted bool, confirmed bool) (*ProcessInfo, error) {
	return r.StartProcessWithOptions(StartProcessOptions{
		PluginID:     pluginID,
		Mode:         "process",
		Command:      command,
		Args:         args,
		Cwd:          cwd,
		Port:         port,
		Unrestricted: unrestricted,
		Confirmed:    confirmed,
	})
}

func randomHex(nBytes int) string {
	b := make([]byte, nBytes)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}

func listenLoopbackPort(preferred int, autoPort bool) (net.Listener, int, error) {
	if preferred > 0 {
		ln, err := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", preferred))
		if err == nil {
			return ln, preferred, nil
		}
		if !autoPort {
			return nil, 0, fmt.Errorf("port %d is already in use: %w", preferred, err)
		}
		for candidate := preferred + 1; candidate <= preferred+25 && candidate <= 65535; candidate++ {
			if ln, err := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", candidate)); err == nil {
				return ln, candidate, nil
			}
		}
	}

	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		return nil, 0, fmt.Errorf("failed to allocate free loopback port: %w", err)
	}
	tcpAddr, ok := ln.Addr().(*net.TCPAddr)
	if !ok {
		_ = ln.Close()
		return nil, 0, fmt.Errorf("unexpected listener address type %T", ln.Addr())
	}
	return ln, tcpAddr.Port, nil
}

func pickFreeLoopbackPort(preferred int, autoPort bool) (int, error) {
	if preferred <= 0 && !autoPort {
		return 0, nil
	}
	ln, port, err := listenLoopbackPort(preferred, autoPort)
	if err != nil {
		return 0, err
	}
	_ = ln.Close()
	return port, nil
}

func stopRunningProcessLocked(rp *RunningProcess) {
	if rp == nil {
		return
	}
	if rp.Cancel != nil {
		rp.Cancel()
	}
	if rp.Cmd != nil && rp.Cmd.Process != nil {
		_ = rp.Cmd.Process.Kill()
	}
	if rp.HTTPServer != nil {
		_ = rp.HTTPServer.Close()
	}
	if rp.Listener != nil {
		_ = rp.Listener.Close()
	}
	if rp.Info.Status == "running" {
		rp.Info.Status = "stopped"
	}
}

// StartProcessWithOptions starts either an external background process or the built-in static HTTP file server.
func (r *Runner) StartProcessWithOptions(opts StartProcessOptions) (*ProcessInfo, error) {
	mode := strings.ToLower(strings.TrimSpace(opts.Mode))
	if mode == "" {
		mode = "process"
	}
	if mode != "process" && mode != "static" {
		return nil, fmt.Errorf("unsupported process mode %q", mode)
	}

	if mode == "static" {
		return r.startStaticServer(opts)
	}

	actualPort := opts.Port
	if opts.Port > 0 || opts.AutoPort {
		picked, err := pickFreeLoopbackPort(opts.Port, opts.AutoPort)
		if err != nil {
			return nil, err
		}
		actualPort = picked
	}

	resolvedArgs := make([]string, len(opts.Args))
	for i, arg := range opts.Args {
		if actualPort > 0 {
			resolvedArgs[i] = strings.ReplaceAll(arg, "{port}", strconv.Itoa(actualPort))
		} else {
			resolvedArgs[i] = arg
		}
	}

	if err := ValidateCommand(opts.Command, resolvedArgs, opts.Unrestricted, opts.Confirmed); err != nil {
		return nil, err
	}

	ctx, cancel := context.WithCancel(context.Background())
	cmd := exec.CommandContext(ctx, opts.Command, resolvedArgs...)
	if opts.Cwd != "" {
		cmd.Dir = opts.Cwd
	}

	logBuf := NewRingBuffer(64 * 1024) // 64 KB rolling log
	cmd.Stdout = logBuf
	cmd.Stderr = logBuf

	if err := cmd.Start(); err != nil {
		cancel()
		return nil, fmt.Errorf("failed to start process %s: %w", opts.Command, err)
	}

	procID := "proc_" + randomHex(8)
	token := randomHex(32)
	proxyURL := fmt.Sprintf("/api/plugin-processes/%s/p/%s/", procID, token)
	exitCh := make(chan struct{})

	info := ProcessInfo{
		ID:         procID,
		PluginID:   opts.PluginID,
		Mode:       "process",
		Command:    opts.Command,
		Args:       resolvedArgs,
		Cwd:        opts.Cwd,
		Pid:        cmd.Process.Pid,
		Port:       actualPort,
		ProxyToken: token,
		ProxyURL:   proxyURL,
		StartedAt:  time.Now(),
		Status:     "running",
	}

	rp := &RunningProcess{
		Info:      info,
		Cmd:       cmd,
		Cancel:    cancel,
		LogBuffer: logBuf,
		ExitCh:    exitCh,
	}

	r.mu.Lock()
	if len(r.processes) >= 50 {
		r.pruneStoppedLocked()
	}
	r.processes[procID] = rp
	r.mu.Unlock()

	// Monitor exit in background
	go func() {
		waitErr := cmd.Wait()
		r.mu.Lock()
		if p, ok := r.processes[procID]; ok && p.Info.Status == "running" {
			if waitErr != nil {
				p.Info.Status = "failed"
			} else {
				p.Info.Status = "stopped"
			}
		}
		r.mu.Unlock()
		close(exitCh)
	}()

	if opts.WaitReady {
		if err := r.waitProcessReady(procID, rp, exitCh, actualPort, logBuf); err != nil {
			return nil, err
		}
	}

	infoCopy := info
	return &infoCopy, nil
}

func (r *Runner) waitProcessReady(procID string, rp *RunningProcess, exitCh <-chan struct{}, port int, logBuf *RingBuffer) error {
	deadline := time.Now().Add(2500 * time.Millisecond)
	for {
		select {
		case <-exitCh:
			r.mu.Lock()
			delete(r.processes, procID)
			r.mu.Unlock()
			logs := strings.TrimSpace(logBuf.String())
			return fmt.Errorf("process exited prematurely: %s", logs)
		default:
		}

		if port > 0 {
			conn, err := net.DialTimeout("tcp", fmt.Sprintf("127.0.0.1:%d", port), 100*time.Millisecond)
			if err == nil {
				_ = conn.Close()
				return nil
			}
		} else if time.Since(rp.Info.StartedAt) >= 150*time.Millisecond {
			return nil
		}

		if time.Now().After(deadline) {
			r.mu.Lock()
			stopRunningProcessLocked(rp)
			delete(r.processes, procID)
			r.mu.Unlock()
			logs := strings.TrimSpace(logBuf.String())
			return fmt.Errorf("process did not open port %d within timeout: %s", port, logs)
		}

		select {
		case <-exitCh:
			continue
		case <-time.After(50 * time.Millisecond):
		}
	}
}

func (r *Runner) startStaticServer(opts StartProcessOptions) (*ProcessInfo, error) {
	cwd := strings.TrimSpace(opts.Cwd)
	if cwd == "" {
		return nil, fmt.Errorf("static server requires a working directory (cwd)")
	}
	st, err := os.Stat(cwd)
	if err != nil {
		return nil, fmt.Errorf("static root %q is not accessible: %w", cwd, err)
	}
	if !st.IsDir() {
		return nil, fmt.Errorf("static root %q is not a directory", cwd)
	}

	ln, actualPort, err := listenLoopbackPort(opts.Port, opts.AutoPort)
	if err != nil {
		return nil, err
	}

	procID := "proc_" + randomHex(8)
	token := randomHex(32)
	proxyURL := fmt.Sprintf("/api/plugin-processes/%s/p/%s/", procID, token)
	logBuf := NewRingBuffer(64 * 1024)
	exitCh := make(chan struct{})
	_, cancel := context.WithCancel(context.Background())

	fileServer := http.FileServer(http.Dir(cwd))
	handler := http.HandlerFunc(func(w http.ResponseWriter, req *http.Request) {
		w.Header().Set("Cache-Control", "no-store, no-cache, must-revalidate")
		w.Header().Set("Pragma", "no-cache")
		_, _ = fmt.Fprintf(logBuf, "[static] %s %s\n", req.Method, req.URL.Path)
		fileServer.ServeHTTP(w, req)
	})
	srv := &http.Server{
		Handler:           handler,
		ReadHeaderTimeout: 10 * time.Second,
	}

	info := ProcessInfo{
		ID:         procID,
		PluginID:   opts.PluginID,
		Mode:       "static",
		Command:    "__builtin_static__",
		Args:       []string{cwd},
		Cwd:        cwd,
		Pid:        0,
		Port:       actualPort,
		ProxyToken: token,
		ProxyURL:   proxyURL,
		StartedAt:  time.Now(),
		Status:     "running",
	}

	rp := &RunningProcess{
		Info:       info,
		HTTPServer: srv,
		Listener:   ln,
		Cancel:     cancel,
		LogBuffer:  logBuf,
		ExitCh:     exitCh,
	}

	r.mu.Lock()
	if len(r.processes) >= 50 {
		r.pruneStoppedLocked()
	}
	r.processes[procID] = rp
	r.mu.Unlock()

	go func() {
		serveErr := srv.Serve(ln)
		r.mu.Lock()
		if p, ok := r.processes[procID]; ok && p.Info.Status == "running" {
			if serveErr != nil && !errors.Is(serveErr, http.ErrServerClosed) {
				p.Info.Status = "failed"
				_, _ = fmt.Fprintf(logBuf, "[static] server error: %v\n", serveErr)
			} else {
				p.Info.Status = "stopped"
			}
		}
		r.mu.Unlock()
		close(exitCh)
	}()

	infoCopy := info
	return &infoCopy, nil
}

// GetProcess returns a snapshot of a tracked process by ID.
func (r *Runner) GetProcess(procID string) (*RunningProcess, bool) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	rp, ok := r.processes[procID]
	if !ok {
		return nil, false
	}
	copyRP := *rp
	return &copyRP, true
}

// StopProcess terminates a background process by ID.
func (r *Runner) StopProcess(procID string) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	rp, ok := r.processes[procID]
	if !ok {
		return fmt.Errorf("process %s not found", procID)
	}

	stopRunningProcessLocked(rp)
	delete(r.processes, procID)
	return nil
}

// StopAllForPlugin terminates all processes started by a specific plugin.
func (r *Runner) StopAllForPlugin(pluginID string) {
	r.mu.Lock()
	defer r.mu.Unlock()

	for id, rp := range r.processes {
		if rp.Info.PluginID == pluginID {
			stopRunningProcessLocked(rp)
			delete(r.processes, id)
		}
	}
}

// ListProcesses returns all currently active processes.
func (r *Runner) ListProcesses() []ProcessInfo {
	r.mu.RLock()
	defer r.mu.RUnlock()

	res := make([]ProcessInfo, 0, len(r.processes))
	for _, rp := range r.processes {
		res = append(res, rp.Info)
	}
	return res
}

// GetProcessLogs retrieves in-memory logs for a process.
func (r *Runner) GetProcessLogs(procID string) (string, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	rp, ok := r.processes[procID]
	if !ok {
		return "", fmt.Errorf("process %s not found", procID)
	}
	return rp.LogBuffer.String(), nil
}

// Shutdown terminates all managed processes.
func (r *Runner) Shutdown() {
	r.mu.Lock()
	defer r.mu.Unlock()

	for _, rp := range r.processes {
		stopRunningProcessLocked(rp)
	}
	r.processes = make(map[string]*RunningProcess)
}

func (r *Runner) pruneStoppedLocked() {
	for id, p := range r.processes {
		if p.Info.Status == "stopped" || p.Info.Status == "failed" {
			delete(r.processes, id)
		}
	}
}
