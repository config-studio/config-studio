package agent

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"
)

func (s *Server) handleAgentUpgrade(w http.ResponseWriter, r *http.Request) {
	ctx := s.authenticate(w, r)
	if ctx == nil {
		return
	}
	if ctx.Level < AccessReadWrite || !ctx.IsMaster {
		jsonError(w, http.StatusForbidden, "master read/write privileges required for agent upgrade")
		return
	}

	expectedSHA := strings.ToLower(strings.TrimSpace(r.Header.Get("X-SHA256")))
	if len(expectedSHA) != 64 {
		jsonError(w, http.StatusBadRequest, "valid 64-char hex X-SHA256 header is required")
		return
	}

	exePath := s.exePathOverride
	if exePath == "" {
		var err error
		exePath, err = os.Executable()
		if err != nil {
			jsonError(w, http.StatusInternalServerError, "failed to resolve agent executable path: "+err.Error())
			return
		}
		if resolved, err := filepath.EvalSymlinks(exePath); err == nil {
			exePath = resolved
		}
	}

	exeDir := filepath.Dir(exePath)
	tmpPath := filepath.Join(exeDir, ".config-studio-agent.upgrade.tmp")
	f, err := os.OpenFile(tmpPath, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0755)
	if err != nil {
		jsonError(w, http.StatusInternalServerError, "failed to open staging binary file: "+err.Error())
		return
	}

	cleanupTmp := true
	defer func() {
		if f != nil {
			_ = f.Close()
		}
		if cleanupTmp {
			_ = os.Remove(tmpPath)
		}
	}()

	hasher := sha256.New()
	var magicBuf [4]byte
	var totalBytes int64
	buf := make([]byte, 32*1024)
	for {
		n, readErr := r.Body.Read(buf)
		if n > 0 {
			chunk := buf[:n]
			if totalBytes < 4 {
				copied := copy(magicBuf[totalBytes:], chunk)
				_ = copied
			}
			totalBytes += int64(n)
			if _, wErr := f.Write(chunk); wErr != nil {
				jsonError(w, http.StatusInternalServerError, "failed to write staging binary: "+wErr.Error())
				return
			}
			_, _ = hasher.Write(chunk)
		}
		if readErr == io.EOF {
			break
		}
		if readErr != nil {
			jsonError(w, http.StatusBadRequest, "failed to read upgrade payload: "+readErr.Error())
			return
		}
	}

	if totalBytes == 0 {
		jsonError(w, http.StatusBadRequest, "empty upgrade payload")
		return
	}

	actualSHA := hex.EncodeToString(hasher.Sum(nil))
	if actualSHA != expectedSHA {
		jsonError(w, http.StatusBadRequest, fmt.Sprintf("sha256 mismatch: expected %s, got %s", expectedSHA, actualSHA))
		return
	}

	if runtime.GOOS == "linux" && !bytes.Equal(magicBuf[:], []byte{0x7f, 'E', 'L', 'F'}) {
		jsonError(w, http.StatusBadRequest, "invalid linux binary: ELF magic header expected")
		return
	}

	if err := f.Chmod(0755); err != nil {
		jsonError(w, http.StatusInternalServerError, "failed to mark staging binary executable: "+err.Error())
		return
	}
	if err := f.Close(); err != nil {
		f = nil
		jsonError(w, http.StatusInternalServerError, "failed to close staging binary: "+err.Error())
		return
	}
	f = nil

	bakPath := exePath + ".bak"
	_ = os.Remove(bakPath)
	hadExisting := false
	if _, statErr := os.Stat(exePath); statErr == nil {
		hadExisting = true
		if err := os.Rename(exePath, bakPath); err != nil {
			jsonError(w, http.StatusInternalServerError, "failed to backup current binary: "+err.Error())
			return
		}
	}

	if err := os.Rename(tmpPath, exePath); err != nil {
		if hadExisting {
			_ = os.Rename(bakPath, exePath)
		}
		jsonError(w, http.StatusInternalServerError, "failed to replace agent binary: "+err.Error())
		return
	}
	cleanupTmp = false

	jsonResponse(w, http.StatusOK, map[string]any{
		"success":         true,
		"restarting":      true,
		"sha256":          actualSHA,
		"previousVersion": s.version,
	})

	go func() {
		time.Sleep(300 * time.Millisecond)
		if s.restartHook != nil {
			if err := s.restartHook(exePath); err != nil {
				log.Printf("[Agent] restartHook error: %v", err)
			}
			return
		}
		s.performSelfRestart(exePath)
	}()
}

func (s *Server) performSelfRestart(exePath string) {
	if runtime.GOOS == "linux" {
		if out, err := exec.Command("systemctl", "is-active", "config-studio-agent").CombinedOutput(); err == nil && strings.TrimSpace(string(out)) == "active" {
			log.Printf("[Agent] Restarting via systemd...")
			_ = exec.Command("systemctl", "restart", "config-studio-agent").Run()
			return
		}
		if err := exec.Command("rc-service", "config-studio-agent", "status").Run(); err == nil {
			log.Printf("[Agent] Restarting via OpenRC...")
			_ = exec.Command("rc-service", "config-studio-agent", "restart").Run()
			return
		}
	}

	if s.srv != nil {
		ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
		_ = s.srv.Shutdown(ctx)
		cancel()
	}
	if err := reexecBinary(exePath); err != nil {
		log.Printf("[Agent] reexec failed: %v, exiting for supervisor restart", err)
		os.Exit(0)
	}
}

type agentUninstallRequest struct {
	RemoveConfig bool `json:"removeConfig"`
}

func (s *Server) handleAgentUninstall(w http.ResponseWriter, r *http.Request) {
	ctx := s.authenticate(w, r)
	if ctx == nil {
		return
	}
	if ctx.Level < AccessReadWrite || !ctx.IsMaster {
		jsonError(w, http.StatusForbidden, "master read/write privileges required for agent uninstall")
		return
	}

	var req agentUninstallRequest
	if r.Body != nil {
		_ = json.NewDecoder(r.Body).Decode(&req)
	}

	jsonResponse(w, http.StatusOK, map[string]any{
		"success":      true,
		"uninstalling": true,
		"removeConfig": req.RemoveConfig,
	})

	go func() {
		time.Sleep(300 * time.Millisecond)
		if s.uninstallHook != nil {
			if err := s.uninstallHook(req.RemoveConfig); err != nil {
				log.Printf("[Agent] uninstallHook error: %v", err)
			}
			return
		}
		s.performSelfUninstall(req.RemoveConfig)
	}()
}

func (s *Server) performSelfUninstall(removeConfig bool) {
	exePath := s.exePathOverride
	if exePath == "" {
		if p, err := os.Executable(); err == nil {
			if resolved, err := filepath.EvalSymlinks(p); err == nil {
				exePath = resolved
			} else {
				exePath = p
			}
		}
	}

	if runtime.GOOS == "linux" {
		if exePath != "" {
			_ = os.Remove(exePath)
			_ = os.Remove(exePath + ".bak")
			_ = os.Remove(filepath.Join(filepath.Dir(exePath), ".config-studio-agent.upgrade.tmp"))
		}
		if removeConfig {
			if s.cfg != nil && s.cfg.filePath != "" {
				_ = os.Remove(s.cfg.filePath)
			}
			_ = os.Remove("/etc/config-studio/agent.yaml")
		}
		// Remove systemd service if present
		if _, err := os.Stat("/etc/systemd/system/config-studio-agent.service"); err == nil {
			_ = exec.Command("systemctl", "disable", "config-studio-agent").Run()
			_ = os.Remove("/etc/systemd/system/config-studio-agent.service")
			_ = exec.Command("systemctl", "daemon-reload").Run()
			_ = exec.Command("systemctl", "stop", "config-studio-agent").Run()
		}
		// Remove OpenRC service if present
		if _, err := os.Stat("/etc/init.d/config-studio-agent"); err == nil {
			_ = exec.Command("rc-update", "del", "config-studio-agent", "default").Run()
			_ = os.Remove("/etc/init.d/config-studio-agent")
			_ = exec.Command("rc-service", "config-studio-agent", "stop").Run()
		}
	}

	os.Exit(0)
}
