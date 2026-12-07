package server

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"strings"
	"time"

	"config-studio/internal/audit"
	"config-studio/internal/fleet"
	"config-studio/internal/hosts"
)

// handleListServers returns all configured fleet servers.
func (s *Server) handleListServers(w http.ResponseWriter, r *http.Request) {
	if s.fleet == nil {
		jsonError(w, http.StatusInternalServerError, "fleet manager not initialized")
		return
	}

	servers := s.fleet.ListServers()

	// Enrich servers with Core Host connection details if linked via SSHHostRef
	if s.hosts != nil {
		for i := range servers {
			if servers[i].SSHHostRef != "" {
				if h, err := s.hosts.Get(servers[i].SSHHostRef); err == nil && h != nil {
					if servers[i].Name == "" {
						servers[i].Name = h.Name
					}
					if servers[i].Connection.SSH == nil {
						servers[i].Connection.SSH = &fleet.SSHConnectionConfig{
							Enabled:   true,
							Host:      h.Host,
							Port:      h.Port,
							User:      h.User,
							Identity:  h.IdentityID,
							ProxyJump: h.ProxyJump,
						}
					}
					if servers[i].Host == "" {
						servers[i].Host = h.Host
					}
					if servers[i].Port <= 0 {
						servers[i].Port = h.Port
					}
					if servers[i].User == "" {
						servers[i].User = h.User
					}
					if servers[i].Identity == "" {
						servers[i].Identity = h.IdentityID
					}
				}
			}
		}

		// Only merge unlinked Core Hosts if explicitly requested (?includeHosts=true)
		if r.URL.Query().Get("includeHosts") == "true" {
			existingMap := make(map[string]bool)
			for _, srv := range servers {
				existingMap[srv.ID] = true
				if srv.SSHHostRef != "" {
					existingMap[srv.SSHHostRef] = true
				}
			}

			coreHosts := s.hosts.List()
			for _, h := range coreHosts {
				key := fmt.Sprintf("%s@%s:%d", strings.ToLower(strings.TrimSpace(h.User)), strings.ToLower(strings.TrimSpace(h.Host)), h.NormalizedPort())
				if !existingMap[h.ID] && !existingMap[key] && h.ID != "localhost" && h.ID != "local" {
					node := fleet.ServerNode{
						ID:          h.ID,
						Name:        h.Name,
						Description: h.Description,
						Group:       h.Group,
						Tags:        h.Tags,
						Color:       h.Color,
						Icon:        h.Icon,
						SSHHostRef:  h.ID,
						Host:        h.Host,
						Port:        h.Port,
						User:        h.User,
						Identity:    h.IdentityID,
					}
					node.Connection.SSH = &fleet.SSHConnectionConfig{
						Enabled:   true,
						Host:      h.Host,
						Port:      h.Port,
						User:      h.User,
						Identity:  h.IdentityID,
						ProxyJump: h.ProxyJump,
					}
					servers = append(servers, node)
				}
			}
		}
	}

	jsonResponse(w, http.StatusOK, map[string]any{
		"servers": servers,
		"count":   len(servers),
	})
}

// handleAddOrUpdateServer inserts or updates a server in servers.yaml.
func (s *Server) handleAddOrUpdateServer(w http.ResponseWriter, r *http.Request) {
	if s.fleet == nil {
		jsonError(w, http.StatusInternalServerError, "fleet manager not initialized")
		return
	}

	srv, ok := decodeJSON[fleet.ServerNode](w, r, maxJSONBodyBytes)
	if !ok {
		return
	}

	if srv.ID == "" {
		jsonError(w, http.StatusBadRequest, "server 'id' is required")
		return
	}

	// Single Source of Truth: if sshHostRef is provided, link with Core Host
	if srv.SSHHostRef != "" && s.hosts != nil {
		if h, err := s.hosts.Get(srv.SSHHostRef); err == nil && h != nil {
			if srv.Name == "" {
				srv.Name = h.Name
			}
		}
	} else if s.hosts != nil && srv.ID != "localhost" && srv.ID != "local" {
		// Mirror SSH config to Core Host Storage and link ref
		if srv.Connection.SSH != nil && srv.Connection.SSH.Enabled && strings.TrimSpace(srv.Connection.SSH.Host) != "" {
			h, err := s.hosts.Save(&hosts.Host{
				ID:          srv.ID,
				Name:        srv.Name,
				Host:        srv.Connection.SSH.Host,
				Port:        srv.Connection.SSH.Port,
				User:        srv.Connection.SSH.User,
				IdentityID:  srv.Connection.SSH.Identity,
				ProxyJump:   srv.Connection.SSH.ProxyJump,
				Group:       srv.Group,
				Tags:        srv.Tags,
				Color:       srv.Color,
				Icon:        srv.Icon,
				Description: srv.Description,
			})
			if err != nil {
				jsonError(w, http.StatusInternalServerError, "failed to mirror host into core inventory: "+err.Error())
				return
			}
			if h != nil {
				srv.SSHHostRef = h.ID
			}
		}
	}

	srv.Normalize()

	if err := s.fleet.AddOrUpdateServer(srv); err != nil {
		jsonError(w, http.StatusBadRequest, "failed to save server: "+err.Error())
		return
	}

	s.syncAgentRootsToWorkspaces(srv)

	if s.audit != nil {
		_ = s.audit.Log(audit.Event{
			User:     s.getAuditUser(r),
			IP:       r.RemoteAddr,
			Action:   "fleet.server.save",
			Severity: audit.SeverityInfo,
			Target:   srv.ID,
			Details: map[string]any{
				"name":  srv.Name,
				"group": srv.Group,
				"tags":  srv.Tags,
			},
		})
	}

	jsonResponse(w, http.StatusOK, map[string]any{
		"success": true,
		"server":  srv,
	})
}

// handleDeleteServer deletes a server from servers.yaml.
func (s *Server) handleDeleteServer(w http.ResponseWriter, r *http.Request) {
	if s.fleet == nil {
		jsonError(w, http.StatusInternalServerError, "fleet manager not initialized")
		return
	}

	id := r.PathValue("id")
	if id == "" {
		id = strings.TrimPrefix(r.URL.Path, "/api/servers/")
	}
	if id == "" {
		jsonError(w, http.StatusBadRequest, "server id required")
		return
	}

	if id == "localhost" || id == "local" {
		jsonError(w, http.StatusBadRequest, "cannot delete default local node")
		return
	}

	deleteHost := r.URL.Query().Get("deleteHost") == "true"
	deleteSecret := r.URL.Query().Get("deleteSecret") != "false"

	var customVaultSecret string
	if existingSrv, err := s.fleet.GetServer(id); err == nil && existingSrv != nil && existingSrv.Connection.Agent != nil {
		customVaultSecret = strings.TrimSpace(existingSrv.Connection.Agent.VaultSecret)
		if customVaultSecret == "" {
			customVaultSecret = strings.TrimSpace(existingSrv.Connection.Agent.SecretRef)
		}
	}

	fleetErr := s.fleet.DeleteServer(id)

	var hostErr error
	if s.hosts != nil {
		if _, err := s.hosts.Get(id); err == nil {
			if deleteHost || fleetErr != nil {
				hostErr = s.hosts.Delete(id)
			}
		}
	}

	// Wipe associated agent secret from Vault unless deleteSecret=false
	if deleteSecret && s.secrets != nil {
		_ = s.secrets.Delete("agent:" + id)
		if customVaultSecret != "" && customVaultSecret != "agent:"+id {
			_ = s.secrets.Delete(customVaultSecret)
		}
	}

	if fleetErr != nil && hostErr != nil {
		jsonError(w, http.StatusNotFound, fmt.Sprintf("server %q not found in fleet or hosts", id))
		return
	} else if fleetErr != nil && s.hosts == nil {
		jsonError(w, http.StatusNotFound, fleetErr.Error())
		return
	}

	if s.audit != nil {
		_ = s.audit.Log(audit.Event{
			User:     s.getAuditUser(r),
			IP:       r.RemoteAddr,
			Action:   "fleet.server.delete",
			Severity: audit.SeverityWarn,
			Target:   id,
		})
	}

	jsonResponse(w, http.StatusOK, map[string]any{
		"success": true,
		"deleted": id,
	})
}

// handleGetRawServersYAML returns the raw servers.yaml file.
func (s *Server) handleGetRawServersYAML(w http.ResponseWriter, r *http.Request) {
	if s.fleet == nil {
		jsonError(w, http.StatusInternalServerError, "fleet manager not initialized")
		return
	}

	raw, err := s.fleet.GetRawYAML()
	if err != nil {
		jsonError(w, http.StatusInternalServerError, "failed to read servers.yaml: "+err.Error())
		return
	}

	w.Header().Set("Content-Type", "text/yaml; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write([]byte(raw))
}

// handleSetRawServersYAML validates and writes raw servers.yaml content.
func (s *Server) handleSetRawServersYAML(w http.ResponseWriter, r *http.Request) {
	if s.fleet == nil {
		jsonError(w, http.StatusInternalServerError, "fleet manager not initialized")
		return
	}

	req, ok := decodeJSON[struct {
		Content string `json:"content"`
	}](w, r, maxJSONBodyBytes)
	if !ok {
		return
	}

	if err := s.fleet.SetRawYAML(req.Content); err != nil {
		jsonError(w, http.StatusBadRequest, "invalid servers.yaml syntax or schema: "+err.Error())
		return
	}

	if s.audit != nil {
		_ = s.audit.Log(audit.Event{
			User:     s.getAuditUser(r),
			IP:       r.RemoteAddr,
			Action:   "fleet.yaml.raw_save",
			Severity: audit.SeverityWarn,
			Target:   "servers.yaml",
		})
	}

	jsonResponse(w, http.StatusOK, map[string]any{
		"success": true,
		"servers": s.fleet.ListServers(),
	})
}

// handlePingServer checks connectivity to a server node.
func (s *Server) handlePingServer(w http.ResponseWriter, r *http.Request) {
	if s.fleet == nil {
		jsonError(w, http.StatusInternalServerError, "fleet manager not initialized")
		return
	}

	id := r.PathValue("id")
	if id == "" {
		id = strings.TrimPrefix(r.URL.Path, "/api/servers/ping/")
	}
	if id == "" {
		jsonError(w, http.StatusBadRequest, "server id required")
		return
	}

	res := s.fleet.Ping(r.Context(), id)
	jsonResponse(w, http.StatusOK, res)
}



// handleInstallAgent installs config-studio-agent daemon to a remote SSH server.
func (s *Server) handleInstallAgent(w http.ResponseWriter, r *http.Request) {
	if s.fleet == nil {
		jsonError(w, http.StatusInternalServerError, "fleet manager not initialized")
		return
	}

	id := r.PathValue("id")
	if id == "" {
		id = strings.TrimPrefix(r.URL.Path, "/api/servers/install-agent/")
	}
	if id == "" {
		jsonError(w, http.StatusBadRequest, "server id required")
		return
	}

	opts, ok := decodeOptionalJSON[fleet.InstallAgentOptions](w, r, maxJSONBodyBytes)
	if !ok {
		return
	}

	res, err := s.fleet.InstallAgent(r.Context(), id, opts, s.ssh, s.secrets)
	if err != nil {
		if s.audit != nil {
			_ = s.audit.Log(audit.Event{
				User:     s.getAuditUser(r),
				IP:       r.RemoteAddr,
				Action:   "fleet.agent.install_error",
				Severity: audit.SeverityError,
				Target:   id,
				Details:  map[string]any{"error": err.Error(), "port": opts.Port},
			})
		}
		if res == nil {
			res = &fleet.InstallAgentResult{
				Success: false,
				Error:   err.Error(),
				Logs:    []string{err.Error()},
			}
		}
		jsonResponse(w, http.StatusInternalServerError, res)
		return
	}

	if s.audit != nil {
		_ = s.audit.Log(audit.Event{
			User:     s.getAuditUser(r),
			IP:       r.RemoteAddr,
			Action:   "fleet.agent.install",
			Severity: audit.SeverityInfo,
			Target:   id,
			Details:  map[string]any{"port": opts.Port, "agentUrl": res.AgentURL},
		})
	}

	jsonResponse(w, http.StatusOK, res)
}

func (s *Server) handleUninstallAgent(w http.ResponseWriter, r *http.Request) {
	if s.fleet == nil {
		jsonError(w, http.StatusInternalServerError, "fleet manager not initialized")
		return
	}
	id := r.PathValue("id")
	if id == "" {
		jsonError(w, http.StatusBadRequest, "server id required")
		return
	}

	opts, ok := decodeOptionalJSON[fleet.UninstallAgentOptions](w, r, maxJSONBodyBytes)
	if !ok {
		return
	}

	res, err := s.fleet.UninstallAgent(r.Context(), id, opts, s.ssh, s.secrets)
	if err != nil {
		if res == nil {
			res = &fleet.UninstallAgentResult{
				Success: false,
				Error:   err.Error(),
				Logs:    []string{err.Error()},
			}
		}
		jsonResponse(w, http.StatusInternalServerError, res)
		return
	}

	if s.audit != nil {
		_ = s.audit.Log(audit.Event{
			User:     s.getAuditUser(r),
			IP:       r.RemoteAddr,
			Action:   "fleet.agent.uninstall",
			Severity: audit.SeverityInfo,
			Target:   id,
			Details:  map[string]any{"method": res.Method, "removeConfig": opts.RemoveConfig, "success": res.Success, "unsupported": res.Unsupported},
		})
	}

	jsonResponse(w, http.StatusOK, res)
}

// handleBatchInstallAgents provisions agents on multiple servers concurrently with optional SSE streaming.
func (s *Server) handleBatchInstallAgents(w http.ResponseWriter, r *http.Request) {
	if s.fleet == nil {
		jsonError(w, http.StatusInternalServerError, "fleet manager not initialized")
		return
	}

	var opts fleet.BatchInstallOptions
	if r.Method == http.MethodGet {
		if idsStr := r.URL.Query().Get("ids"); idsStr != "" {
			opts.ServerIDs = strings.Split(idsStr, ",")
		}
		if cStr := r.URL.Query().Get("concurrency"); cStr != "" {
			_, _ = fmt.Sscanf(cStr, "%d", &opts.Concurrency)
		}
		if sStr := r.URL.Query().Get("skipHealthy"); sStr == "true" || sStr == "1" {
			opts.SkipHealthy = true
		}
		if pStr := r.URL.Query().Get("port"); pStr != "" {
			_, _ = fmt.Sscanf(pStr, "%d", &opts.Options.Port)
		}
		if sudoStr := r.URL.Query().Get("useSudo"); sudoStr == "true" || sudoStr == "1" {
			opts.Options.UseSudo = true
		}
		opts.Options.ServiceType = r.URL.Query().Get("serviceType")
	} else {
		var ok bool
		opts, ok = decodeOptionalJSON[fleet.BatchInstallOptions](w, r, maxJSONBodyBytes)
		if !ok {
			return
		}
	}

	isSSE := r.Method == http.MethodGet || r.Header.Get("Accept") == "text/event-stream" || r.URL.Query().Get("stream") == "true"
	if isSSE {
		w.Header().Set("Content-Type", "text/event-stream")
		w.Header().Set("Cache-Control", "no-cache")
		w.Header().Set("Connection", "keep-alive")
		w.Header().Set("X-Accel-Buffering", "no")

		flusher, ok := w.(http.Flusher)
		if !ok {
			jsonError(w, http.StatusInternalServerError, "Streaming unsupported")
			return
		}

		flusher.Flush()

		sendEvent := func(eventType string, data any) {
			bytesData, _ := json.Marshal(data)
			_, _ = fmt.Fprintf(w, "event: %s\ndata: %s\n\n", eventType, bytesData)
			flusher.Flush()
		}

		res, err := s.fleet.BatchInstallAgents(r.Context(), opts, s.ssh, s.secrets, func(st fleet.BatchHostStatus) {
			sendEvent("progress", st)
		})

		if err != nil {
			sendEvent("error", map[string]string{"error": err.Error()})
		} else {
			sendEvent("done", res)
		}

		if s.audit != nil {
			details := map[string]any{}
			if res != nil {
				details["total"] = res.Total
				details["success"] = res.Success
				details["failed"] = res.Failed
				details["skipped"] = res.Skipped
			}
			if err != nil {
				details["error"] = err.Error()
			}
			_ = s.audit.Log(audit.Event{
				User:     s.getAuditUser(r),
				IP:       r.RemoteAddr,
				Action:   "fleet.agent.batch_install",
				Severity: audit.SeverityInfo,
				Target:   "fleet",
				Details:  details,
			})
		}
		return
	}

	res, err := s.fleet.BatchInstallAgents(r.Context(), opts, s.ssh, s.secrets, nil)
	if err != nil {
		jsonResponse(w, http.StatusInternalServerError, map[string]any{"error": err.Error(), "result": res})
		return
	}

	if s.audit != nil {
		details := map[string]any{}
		if res != nil {
			details["total"] = res.Total
			details["success"] = res.Success
			details["failed"] = res.Failed
			details["skipped"] = res.Skipped
		}
		_ = s.audit.Log(audit.Event{
			User:     s.getAuditUser(r),
			IP:       r.RemoteAddr,
			Action:   "fleet.agent.batch_install",
			Severity: audit.SeverityInfo,
			Target:   "fleet",
			Details:  details,
		})
	}

	jsonResponse(w, http.StatusOK, res)
}

type probeAgentRequest struct {
	URL           string `json:"url"`
	Authorization string `json:"authorization"`
	TimeoutMs     int    `json:"timeoutMs"`
}

func isBlockedProbeIP(ip net.IP) bool {
	if ip == nil {
		return false
	}
	if ip.IsLinkLocalUnicast() || ip.IsLinkLocalMulticast() || ip.IsUnspecified() {
		return true
	}
	if ip4 := ip.To4(); ip4 != nil && ip4[0] == 0 {
		return true
	}
	// AWS/cloud IPv6 metadata address
	if meta := net.ParseIP("fd00:ec2::254"); meta != nil && ip.Equal(meta) {
		return true
	}
	return false
}

// handleProbeAgent safely probes a candidate remote agent's /api/status endpoint from the backend
// to bypass browser Mixed Content / CORS / PNA restrictions while blocking cloud-metadata SSRF targets.
func (s *Server) handleProbeAgent(w http.ResponseWriter, r *http.Request) {
	req, ok := decodeJSON[probeAgentRequest](w, r, maxJSONBodyBytes)
	if !ok {
		return
	}

	rawURL := strings.TrimSpace(req.URL)
	parsed, err := url.Parse(rawURL)
	if err != nil || (parsed.Scheme != "http" && parsed.Scheme != "https") || parsed.Hostname() == "" || parsed.User != nil {
		jsonError(w, http.StatusBadRequest, "invalid agent URL: http(s) URL with host and no credentials is required")
		return
	}

	host := parsed.Hostname()
	if ip := net.ParseIP(host); ip != nil {
		if isBlockedProbeIP(ip) {
			jsonError(w, http.StatusForbidden, "probe target IP is blocked by security policy")
			return
		}
	} else if ips, err := net.LookupIP(host); err == nil {
		for _, ip := range ips {
			if isBlockedProbeIP(ip) {
				jsonError(w, http.StatusForbidden, "probe target resolves to a blocked IP address")
				return
			}
		}
	}

	targetURL := (&url.URL{
		Scheme: parsed.Scheme,
		Host:   parsed.Host,
		Path:   "/api/status",
	}).String()

	timeout := 3500 * time.Millisecond
	if req.TimeoutMs > 0 {
		if req.TimeoutMs > 10000 {
			req.TimeoutMs = 10000
		}
		timeout = time.Duration(req.TimeoutMs) * time.Millisecond
	}

	baseClient := s.getProxyClient()
	probeClient := &http.Client{
		Transport: baseClient.Transport,
		Timeout:   timeout,
		CheckRedirect: func(*http.Request, []*http.Request) error {
			return http.ErrUseLastResponse
		},
	}

	probeReq, err := http.NewRequestWithContext(r.Context(), http.MethodGet, targetURL, nil)
	if err != nil {
		jsonError(w, http.StatusBadRequest, "failed to create probe request: "+err.Error())
		return
	}

	nonceBytes := make([]byte, 8)
	_, _ = rand.Read(nonceBytes)
	probeReq.Header.Set("X-Nonce", fmt.Sprintf("%d-%s", time.Now().UnixNano(), hex.EncodeToString(nonceBytes)))
	if auth := strings.TrimSpace(req.Authorization); auth != "" {
		probeReq.Header.Set("Authorization", auth)
	}

	resp, err := probeClient.Do(probeReq)
	if err != nil {
		jsonResponse(w, http.StatusOK, map[string]any{
			"ok":     false,
			"status": 0,
			"error":  err.Error(),
		})
		return
	}
	defer resp.Body.Close()

	bodyBytes, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	var parsedData any
	if len(bodyBytes) > 0 {
		if err := json.Unmarshal(bodyBytes, &parsedData); err != nil {
			parsedData = string(bodyBytes)
		}
	}

	jsonResponse(w, http.StatusOK, map[string]any{
		"ok":     resp.StatusCode >= 200 && resp.StatusCode < 300,
		"status": resp.StatusCode,
		"data":   parsedData,
	})
}



