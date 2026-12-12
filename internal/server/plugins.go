package server

import (
	"crypto/subtle"
	"errors"
	"fmt"
	"net/http"
	"net/http/httputil"
	"net/url"
	"path/filepath"
	"strings"

	"config-studio/internal/audit"
	"config-studio/internal/plugin"
)

func (s *Server) handleListPlugins(w http.ResponseWriter, r *http.Request) {
	plugins, err := s.plugins.ListPlugins()
	if err != nil {
		jsonError(w, http.StatusInternalServerError, "failed to list plugins: "+err.Error())
		return
	}
	if plugins == nil {
		plugins = []plugin.Plugin{}
	}
	jsonResponse(w, http.StatusOK, map[string]any{"plugins": plugins})
}

func (s *Server) handleTogglePlugin(w http.ResponseWriter, r *http.Request) {
	req, ok := decodeJSON[struct {
		ID      string `json:"id"`
		Enabled bool   `json:"enabled"`
	}](w, r, maxJSONBodyBytes)
	if !ok {
		return
	}
	if req.ID == "" {
		jsonError(w, http.StatusBadRequest, "plugin id is required")
		return
	}

	if err := s.plugins.TogglePlugin(req.ID, req.Enabled); err != nil {
		var depErr *plugin.DependencyInUseError
		if errors.As(err, &depErr) {
			jsonResponse(w, http.StatusConflict, map[string]any{
				"error":      "dependency_in_use",
				"message":    err.Error(),
				"pluginId":   depErr.PluginID,
				"dependents": depErr.Dependents,
			})
			return
		}
		jsonError(w, http.StatusInternalServerError, err.Error())
		return
	}

	if s.audit != nil {
		_ = s.audit.Log(audit.Event{
			User:     s.getAuditUser(r),
			IP:       r.RemoteAddr,
			Action:   audit.ActionPluginToggle,
			Severity: audit.SeverityInfo,
			Target:   req.ID,
			Details:  map[string]any{"enabled": req.Enabled},
		})
	}

	p, err := s.plugins.GetPlugin(req.ID)
	if err != nil {
		jsonResponse(w, http.StatusOK, map[string]any{"status": "ok", "id": req.ID, "enabled": req.Enabled})
		return
	}
	jsonResponse(w, http.StatusOK, p)
}

func (s *Server) handleInspectPluginUpload(w http.ResponseWriter, r *http.Request) {
	if err := r.ParseMultipartForm(50 << 20); err != nil { // 50MB max
		jsonError(w, http.StatusBadRequest, "file too large or invalid multipart form")
		return
	}

	file, header, err := r.FormFile("plugin")
	if err != nil {
		jsonError(w, http.StatusBadRequest, "missing 'plugin' file parameter: "+err.Error())
		return
	}
	defer file.Close()

	filename := strings.ToLower(header.Filename)
	if !strings.HasSuffix(filename, ".zip") && !strings.HasSuffix(filename, ".cspkg") {
		jsonError(w, http.StatusBadRequest, "only .zip archives or .cspkg packages are supported for plugin inspection")
		return
	}

	pending, err := s.plugins.InspectZip(file, header.Size, "")
	if err != nil {
		jsonError(w, http.StatusBadRequest, "failed to inspect plugin: "+err.Error())
		return
	}

	jsonResponse(w, http.StatusOK, map[string]any{
		"status":  "inspected",
		"pending": pending,
	})
}

func (s *Server) resolveInspectOptions(rawURL, reqSHA256 string) plugin.InspectOptions {
	opts := plugin.InspectOptions{
		ExpectedSHA256: strings.TrimSpace(reqSHA256),
	}
	if s.plugins != nil && s.plugins.Sources() != nil {
		if catItem, ok := s.plugins.Sources().LookupCatalogItemByURL(rawURL); ok {
			if opts.ExpectedSHA256 == "" && catItem.SHA256 != "" {
				opts.ExpectedSHA256 = catItem.SHA256
			}
			if catItem.Official && catItem.SHA256 != "" {
				opts.RequireChecksum = true
			}
		}
	}
	return opts
}

func (s *Server) handleInspectPluginURL(w http.ResponseWriter, r *http.Request) {
	req, ok := decodeJSON[struct {
		URL    string `json:"url"`
		SHA256 string `json:"sha256,omitempty"`
	}](w, r, maxJSONBodyBytes)
	if !ok {
		return
	}

	if req.URL == "" {
		jsonError(w, http.StatusBadRequest, "url is required")
		return
	}

	pending, err := s.plugins.InspectURLWithOptions(req.URL, s.resolveInspectOptions(req.URL, req.SHA256))
	if err != nil {
		if s.audit != nil {
			_ = s.audit.Log(audit.Event{
				User:     s.getAuditUser(r),
				IP:       r.RemoteAddr,
				Category: audit.CategoryNetwork,
				Action:   audit.ActionNetError,
				Severity: audit.SeverityError,
				Target:   req.URL,
				Details:  map[string]any{"error": err.Error(), "operation": "inspect_url"},
			})
		}
		jsonError(w, http.StatusBadRequest, "failed to inspect plugin from URL: "+err.Error())
		return
	}

	if s.audit != nil && pending != nil {
		_ = s.audit.Log(audit.Event{
			User:     s.getAuditUser(r),
			IP:       r.RemoteAddr,
			Category: audit.CategoryNetwork,
			Action:   audit.ActionNetDownload,
			Severity: audit.SeverityInfo,
			Target:   req.URL,
			Details:  map[string]any{"operation": "inspect_url", "pluginId": pending.Manifest.ID, "version": pending.Manifest.Version},
		})
	}

	jsonResponse(w, http.StatusOK, map[string]any{
		"status":  "inspected",
		"pending": pending,
	})
}

func (s *Server) handleConfirmPluginInstall(w http.ResponseWriter, r *http.Request) {
	req, ok := decodeJSON[struct {
		TempKey string `json:"tempKey"`
	}](w, r, maxJSONBodyBytes)
	if !ok {
		return
	}

	if req.TempKey == "" {
		jsonError(w, http.StatusBadRequest, "tempKey is required")
		return
	}

	installed, err := s.plugins.ConfirmInstall(req.TempKey)
	if err != nil {
		jsonError(w, http.StatusBadRequest, "failed to confirm plugin installation: "+err.Error())
		return
	}

	if s.audit != nil && installed != nil {
		_ = s.audit.Log(audit.Event{
			User:     s.getAuditUser(r),
			IP:       r.RemoteAddr,
			Action:   audit.ActionPluginInstall,
			Severity: audit.SeverityInfo,
			Target:   installed.ID,
			Details: map[string]any{
				"name":        installed.Name,
				"version":     installed.Version,
				"permissions": installed.Permissions,
			},
		})
	}

	jsonResponse(w, http.StatusOK, map[string]any{
		"status": "installed",
		"plugin": installed,
	})
}

func (s *Server) handleCancelPluginInstall(w http.ResponseWriter, r *http.Request) {
	req, ok := decodeJSON[struct {
		TempKey string `json:"tempKey"`
	}](w, r, maxJSONBodyBytes)
	if !ok {
		return
	}

	if req.TempKey != "" {
		_ = s.plugins.CancelInstall(req.TempKey)
	}

	jsonResponse(w, http.StatusOK, map[string]string{"status": "canceled"})
}

func (s *Server) handleInstallPluginUpload(w http.ResponseWriter, r *http.Request) {
	if err := r.ParseMultipartForm(50 << 20); err != nil { // 50MB max
		jsonError(w, http.StatusBadRequest, "file too large or invalid multipart form")
		return
	}

	file, header, err := r.FormFile("plugin")
	if err != nil {
		jsonError(w, http.StatusBadRequest, "missing 'plugin' file parameter: "+err.Error())
		return
	}
	defer file.Close()

	if !strings.HasSuffix(strings.ToLower(header.Filename), ".zip") {
		jsonError(w, http.StatusBadRequest, "only .zip archives are supported for plugin installation")
		return
	}

	installed, err := s.plugins.InstallFromZip(file, header.Size)
	if err != nil {
		jsonError(w, http.StatusBadRequest, "failed to install plugin: "+err.Error())
		return
	}

	if s.audit != nil && installed != nil {
		_ = s.audit.Log(audit.Event{
			User:     s.getAuditUser(r),
			IP:       r.RemoteAddr,
			Action:   audit.ActionPluginInstall,
			Severity: audit.SeverityInfo,
			Target:   installed.ID,
			Details:  map[string]any{"name": installed.Name, "version": installed.Version, "source": "zip"},
		})
	}

	jsonResponse(w, http.StatusOK, map[string]any{
		"status": "installed",
		"plugin": installed,
	})
}

func (s *Server) handleInstallPluginURL(w http.ResponseWriter, r *http.Request) {
	req, ok := decodeJSON[struct {
		URL    string `json:"url"`
		SHA256 string `json:"sha256,omitempty"`
	}](w, r, maxJSONBodyBytes)
	if !ok {
		return
	}

	if req.URL == "" {
		jsonError(w, http.StatusBadRequest, "url is required")
		return
	}

	installed, err := s.plugins.InstallFromURLWithOptions(req.URL, s.resolveInspectOptions(req.URL, req.SHA256))
	if err != nil {
		if s.audit != nil {
			_ = s.audit.Log(audit.Event{
				User:     s.getAuditUser(r),
				IP:       r.RemoteAddr,
				Category: audit.CategoryNetwork,
				Action:   audit.ActionNetError,
				Severity: audit.SeverityError,
				Target:   req.URL,
				Details:  map[string]any{"error": err.Error(), "operation": "install_url"},
			})
		}
		jsonError(w, http.StatusBadRequest, "failed to install plugin from URL: "+err.Error())
		return
	}

	if s.audit != nil && installed != nil {
		_ = s.audit.Log(audit.Event{
			User:     s.getAuditUser(r),
			IP:       r.RemoteAddr,
			Action:   audit.ActionPluginInstall,
			Severity: audit.SeverityInfo,
			Target:   installed.ID,
			Details:  map[string]any{"name": installed.Name, "version": installed.Version, "url": req.URL, "source": "url"},
		})
	}

	jsonResponse(w, http.StatusOK, map[string]any{
		"status": "installed",
		"plugin": installed,
	})
}

func (s *Server) handleDeletePlugin(w http.ResponseWriter, r *http.Request) {
	pluginID := r.PathValue("id")
	if pluginID == "" {
		jsonError(w, http.StatusBadRequest, "plugin id is required")
		return
	}

	if err := s.plugins.DeletePlugin(pluginID); err != nil {
		var depErr *plugin.DependencyInUseError
		if errors.As(err, &depErr) {
			jsonResponse(w, http.StatusConflict, map[string]any{
				"error":      "dependency_in_use",
				"message":    err.Error(),
				"pluginId":   depErr.PluginID,
				"dependents": depErr.Dependents,
			})
			return
		}
		jsonError(w, http.StatusInternalServerError, "failed to delete plugin: "+err.Error())
		return
	}

	if s.audit != nil {
		_ = s.audit.Log(audit.Event{
			User:     s.getAuditUser(r),
			IP:       r.RemoteAddr,
			Action:   audit.ActionPluginDelete,
			Severity: audit.SeverityWarn,
			Target:   pluginID,
		})
	}

	jsonResponse(w, http.StatusOK, map[string]string{"status": "deleted", "id": pluginID})
}

func (s *Server) handleServePluginFile(w http.ResponseWriter, r *http.Request) {
	pluginID := r.PathValue("id")
	relPath := r.PathValue("path")
	if pluginID == "" || relPath == "" {
		http.NotFound(w, r)
		return
	}

	s.plugins.ServeFile(w, r, pluginID, relPath)
}

func hasPluginPermission(permissions []string, required string) bool {
	for _, p := range permissions {
		if p == required || p == "*" {
			return true
		}
		if (p == "terminal.exec" || p == "shell.exec") && (required == "shell.exec" || required == "terminal.exec") {
			return true
		}
	}
	return false
}

func (s *Server) handleExecPluginCommand(w http.ResponseWriter, r *http.Request) {
	req, ok := decodeJSON[plugin.ExecRequest](w, r, maxJSONBodyBytes)
	if !ok {
		return
	}

	if req.Command == "" {
		jsonError(w, http.StatusBadRequest, "command is required")
		return
	}

	settings := s.config.Get()
	unrestricted := settings.PluginExecUnrestricted

	// Capability check: if plugin is specified, verify it has shell.exec or terminal.exec capability.
	// Empty or "core" plugin IDs cannot bypass permission check unless unrestricted mode is enabled.
	if req.PluginID == "" || req.PluginID == "core" {
		if !unrestricted {
			jsonError(w, http.StatusForbidden, "unrestricted execution is disabled; command requires a valid plugin with 'shell.exec' or 'terminal.exec' capability")
			return
		}
	} else {
		p, err := s.plugins.GetPlugin(req.PluginID)
		if err != nil {
			jsonError(w, http.StatusNotFound, fmt.Sprintf("plugin %q not found", req.PluginID))
			return
		}
		if !hasPluginPermission(p.Permissions, "shell.exec") && !hasPluginPermission(p.Permissions, "terminal.exec") {
			jsonError(w, http.StatusForbidden, fmt.Sprintf("plugin %q lacks required 'shell.exec' or 'terminal.exec' capability", req.PluginID))
			return
		}
	}

	// If no cwd specified, default to workdir
	if req.Cwd == "" {
		req.Cwd = s.fs.WorkDir
	}

	resp, err := s.pluginRunner.ExecCommand(r.Context(), req, unrestricted)
	if err != nil && resp == nil {
		jsonError(w, http.StatusForbidden, err.Error())
		return
	}

	if s.audit != nil && resp != nil {
		sev := audit.SeverityInfo
		if resp.ExitCode != 0 {
			sev = audit.SeverityWarn
		}
		_ = s.audit.Log(audit.Event{
			User:     s.getAuditUser(r),
			IP:       r.RemoteAddr,
			Action:   audit.ActionShellExec,
			Severity: sev,
			Target:   req.PluginID,
			Details: map[string]any{
				"command":    req.Command,
				"args":       req.Args,
				"exitCode":   resp.ExitCode,
				"durationMs": resp.DurationMs,
			},
		})
	}

	jsonResponse(w, http.StatusOK, resp)
}

func (s *Server) resolvePluginProcessCwd(rootID, cwd string) (string, error) {
	resolvedCwd := strings.TrimSpace(cwd)
	rootID = strings.TrimSpace(rootID)
	if rootID == "" {
		if resolvedCwd == "" && s.fs != nil {
			return s.fs.WorkDir, nil
		}
		return resolvedCwd, nil
	}
	if s.fs == nil || s.fs.Workspaces == nil {
		return "", fmt.Errorf("workspace manager is not available")
	}
	ws, exists := s.fs.Workspaces.Get(rootID)
	if !exists || strings.TrimSpace(ws.Path) == "" {
		return "", fmt.Errorf("workspace root %q not found", rootID)
	}
	basePath := filepath.Clean(ws.Path)
	if resolvedCwd == "" || resolvedCwd == "." {
		return basePath, nil
	}
	candidate := resolvedCwd
	if !filepath.IsAbs(candidate) {
		candidate = filepath.Join(basePath, candidate)
	}
	candidate = filepath.Clean(candidate)
	rel, err := filepath.Rel(basePath, candidate)
	if err != nil || rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
		return "", fmt.Errorf("cwd %q escapes workspace root %q", cwd, rootID)
	}
	return candidate, nil
}

func (s *Server) handleStartPluginProcess(w http.ResponseWriter, r *http.Request) {
	req, ok := decodeJSON[struct {
		PluginID  string   `json:"pluginId"`
		Mode      string   `json:"mode"`
		Command   string   `json:"command"`
		Args      []string `json:"args"`
		Cwd       string   `json:"cwd"`
		RootID    string   `json:"rootId"`
		Port      int      `json:"port"`
		AutoPort  bool     `json:"autoPort"`
		WaitReady bool     `json:"waitReady"`
		Confirmed bool     `json:"confirmed"`
	}](w, r, maxJSONBodyBytes)
	if !ok {
		return
	}

	mode := strings.ToLower(strings.TrimSpace(req.Mode))
	if mode == "" {
		mode = "process"
	}
	if mode != "process" && mode != "static" {
		jsonError(w, http.StatusBadRequest, "mode must be 'process' or 'static'")
		return
	}
	if mode == "process" && strings.TrimSpace(req.Command) == "" {
		jsonError(w, http.StatusBadRequest, "command is required")
		return
	}

	settings := s.config.Get()
	unrestricted := settings.PluginExecUnrestricted

	// Capability check: if plugin is specified, verify it has required capability
	if req.PluginID == "" || req.PluginID == "core" {
		if !unrestricted {
			jsonError(w, http.StatusForbidden, "execution with core/empty pluginId requires unrestricted plugin execution to be enabled")
			return
		}
	} else {
		p, err := s.plugins.GetPlugin(req.PluginID)
		if err != nil {
			jsonError(w, http.StatusNotFound, fmt.Sprintf("plugin %q not found", req.PluginID))
			return
		}
		hasExec := hasPluginPermission(p.Permissions, "shell.exec") || hasPluginPermission(p.Permissions, "terminal.exec")
		hasNetBind := hasPluginPermission(p.Permissions, "network.bind")
		if mode == "static" {
			if !hasExec && !hasNetBind {
				jsonError(w, http.StatusForbidden, fmt.Sprintf("plugin %q lacks required 'network.bind', 'shell.exec', or 'terminal.exec' capability", req.PluginID))
				return
			}
		} else if !hasExec {
			jsonError(w, http.StatusForbidden, fmt.Sprintf("plugin %q lacks required 'shell.exec' or 'terminal.exec' capability", req.PluginID))
			return
		}
	}

	resolvedCwd, err := s.resolvePluginProcessCwd(req.RootID, req.Cwd)
	if err != nil {
		jsonError(w, http.StatusBadRequest, err.Error())
		return
	}

	info, err := s.pluginRunner.StartProcessWithOptions(plugin.StartProcessOptions{
		PluginID:     req.PluginID,
		Mode:         mode,
		Command:      req.Command,
		Args:         req.Args,
		Cwd:          resolvedCwd,
		Port:         req.Port,
		AutoPort:     req.AutoPort,
		WaitReady:    req.WaitReady,
		Unrestricted: unrestricted,
		Confirmed:    req.Confirmed,
	})
	if err != nil {
		jsonError(w, http.StatusBadRequest, "failed to start process: "+err.Error())
		return
	}

	jsonResponse(w, http.StatusOK, info)
}

func (s *Server) handleProxyPluginProcess(w http.ResponseWriter, r *http.Request) {
	procID := r.PathValue("id")
	token := r.PathValue("token")

	rp, ok := s.pluginRunner.GetProcess(procID)
	if !ok || rp.Info.Status != "running" || rp.Info.Port <= 0 || rp.Info.ProxyToken == "" {
		jsonError(w, http.StatusNotFound, "plugin process not running")
		return
	}
	if subtle.ConstantTimeCompare([]byte(rp.Info.ProxyToken), []byte(token)) != 1 {
		jsonError(w, http.StatusForbidden, "invalid process proxy token")
		return
	}

	prefix := fmt.Sprintf("/api/plugin-processes/%s/p/%s", procID, token)
	if r.URL.Path == prefix {
		redirectTarget := prefix + "/"
		if r.URL.RawQuery != "" {
			redirectTarget += "?" + r.URL.RawQuery
		}
		http.Redirect(w, r, redirectTarget, http.StatusMovedPermanently)
		return
	}

	target, err := url.Parse(fmt.Sprintf("http://127.0.0.1:%d", rp.Info.Port))
	if err != nil {
		jsonError(w, http.StatusInternalServerError, "invalid upstream process target")
		return
	}

	localOrigin := fmt.Sprintf("http://127.0.0.1:%d", rp.Info.Port)
	proxy := httputil.NewSingleHostReverseProxy(target)
	origDirector := proxy.Director
	proxy.Director = func(req *http.Request) {
		origDirector(req)
		trimmed := strings.TrimPrefix(req.URL.Path, prefix)
		if trimmed == "" || !strings.HasPrefix(trimmed, "/") {
			trimmed = "/" + trimmed
		}
		req.URL.Path = trimmed
		if req.URL.RawPath != "" {
			rawTrimmed := strings.TrimPrefix(req.URL.RawPath, prefix)
			if rawTrimmed == "" || !strings.HasPrefix(rawTrimmed, "/") {
				rawTrimmed = "/" + rawTrimmed
			}
			req.URL.RawPath = rawTrimmed
		}
		req.Host = target.Host
		req.Header.Del("Cookie")
		req.Header.Del("Authorization")
		req.Header.Del("X-API-Key")
		req.Header.Del("X-ConfigStudio-Web")
		req.Header.Del("X-Forwarded-User")
		req.Header.Del("Remote-User")
		req.Header.Del("X-Auth-Request-User")
	}
	proxy.ModifyResponse = func(resp *http.Response) error {
		resp.Header.Del("X-Frame-Options")
		if loc := resp.Header.Get("Location"); loc != "" {
			if strings.HasPrefix(loc, localOrigin+"/") {
				resp.Header.Set("Location", prefix+strings.TrimPrefix(loc, localOrigin))
			} else if loc == localOrigin {
				resp.Header.Set("Location", prefix+"/")
			} else if strings.HasPrefix(loc, "/") && !strings.HasPrefix(loc, "//") && !strings.HasPrefix(loc, prefix+"/") {
				resp.Header.Set("Location", prefix+loc)
			}
		}
		return nil
	}
	proxy.ErrorHandler = func(rw http.ResponseWriter, req *http.Request, err error) {
		jsonError(rw, http.StatusBadGateway, "upstream plugin process unavailable: "+err.Error())
	}

	proxy.ServeHTTP(w, r)
}

func (s *Server) handleStopPluginProcess(w http.ResponseWriter, r *http.Request) {
	req, ok := decodeJSON[struct {
		ProcessID string `json:"processId"`
	}](w, r, maxJSONBodyBytes)
	if !ok {
		return
	}

	if req.ProcessID == "" {
		jsonError(w, http.StatusBadRequest, "processId is required")
		return
	}

	if err := s.pluginRunner.StopProcess(req.ProcessID); err != nil {
		jsonError(w, http.StatusBadRequest, err.Error())
		return
	}

	jsonResponse(w, http.StatusOK, map[string]string{"status": "stopped", "processId": req.ProcessID})
}

func (s *Server) handleListPluginProcesses(w http.ResponseWriter, r *http.Request) {
	procs := s.pluginRunner.ListProcesses()
	jsonResponse(w, http.StatusOK, map[string]any{"processes": procs})
}

func (s *Server) handleGetPluginProcessLogs(w http.ResponseWriter, r *http.Request) {
	procID := r.PathValue("id")
	if procID == "" {
		jsonError(w, http.StatusBadRequest, "process id is required")
		return
	}

	logs, err := s.pluginRunner.GetProcessLogs(procID)
	if err != nil {
		jsonError(w, http.StatusNotFound, err.Error())
		return
	}

	jsonResponse(w, http.StatusOK, map[string]string{"processId": procID, "logs": logs})
}

func (s *Server) handleGetPluginSettings(w http.ResponseWriter, r *http.Request) {
	pluginID := r.PathValue("id")
	if pluginID == "" {
		jsonError(w, http.StatusBadRequest, "plugin id is required")
		return
	}

	settings, err := s.plugins.GetPluginSettings(pluginID)
	if err != nil {
		jsonError(w, http.StatusInternalServerError, "failed to get plugin settings: "+err.Error())
		return
	}

	jsonResponse(w, http.StatusOK, map[string]any{"id": pluginID, "settings": settings})
}

func (s *Server) handleSavePluginSettings(w http.ResponseWriter, r *http.Request) {
	pluginID := r.PathValue("id")
	if pluginID == "" {
		jsonError(w, http.StatusBadRequest, "plugin id is required")
		return
	}

	req, ok := decodeJSON[struct {
		Settings map[string]any `json:"settings"`
	}](w, r, maxJSONBodyBytes)
	if !ok {
		return
	}

	if err := s.plugins.SavePluginSettings(pluginID, req.Settings); err != nil {
		jsonError(w, http.StatusInternalServerError, "failed to save plugin settings: "+err.Error())
		return
	}

	if s.audit != nil {
		_ = s.audit.Log(audit.Event{
			User:     s.getAuditUser(r),
			IP:       r.RemoteAddr,
			Category: audit.CategoryPlugin,
			Action:   "plugin.settings.save",
			Severity: audit.SeverityInfo,
			Target:   pluginID,
			Details:  map[string]any{"pluginId": pluginID, "keysCount": len(req.Settings)},
		})
	}

	jsonResponse(w, http.StatusOK, map[string]any{"status": "saved", "id": pluginID, "settings": req.Settings})
}
