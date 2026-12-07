package server

import (
	"fmt"
	"net/http"
	"path"
	"path/filepath"
	"regexp"
	"strings"

	"config-studio/internal/fleet"
	appfs "config-studio/internal/fs"
)

// handleListWorkspaces returns all configured workspace roots filtered by server target.
func (s *Server) handleListWorkspaces(w http.ResponseWriter, r *http.Request) {
	serverTarget := r.URL.Query().Get("server")
	if serverTarget == "" {
		serverTarget = r.Header.Get("X-Remote-Target")
	}

	if s.fs == nil || s.fs.Workspaces == nil {
		workDir := ""
		if s.fs != nil {
			workDir = s.fs.WorkDir
		}
		jsonResponse(w, http.StatusOK, map[string]any{
			"workspaces": []appfs.WorkspaceRoot{
				{
					ID:       "default",
					Name:     "Configs",
					Path:     workDir,
					ReadOnly: false,
					Icon:     "folder",
					Order:    1,
					Server:   "local",
				},
			},
			"defaultRoot": "default",
		})
		return
	}

	// Lazy backfill: if a remote server has no explicit entries in workspaces.yaml yet,
	// materialize workspaces from its configured connection.agent.roots.
	if serverTarget != "" && serverTarget != "local" && s.fleet != nil {
		normalizedTarget := strings.TrimRight(strings.TrimSpace(serverTarget), "/")
		hasStoredRoots := false
		for _, w := range s.fs.Workspaces.List() {
			if strings.EqualFold(strings.TrimRight(strings.TrimSpace(w.Server), "/"), normalizedTarget) {
				hasStoredRoots = true
				break
			}
		}
		if !hasStoredRoots {
			for _, srv := range s.fleet.ListServers() {
				if srv.Connection.Agent != nil && srv.Connection.Agent.Enabled &&
					strings.EqualFold(strings.TrimRight(strings.TrimSpace(srv.Connection.Agent.URL), "/"), normalizedTarget) {
					s.syncAgentRootsToWorkspaces(srv)
					break
				}
			}
		}
	}

	roots := s.fs.Workspaces.ListForServer(serverTarget)
	defaultRoot := ""
	if len(roots) > 0 {
		defaultRoot = roots[0].ID
	}

	jsonResponse(w, http.StatusOK, map[string]any{
		"workspaces":  roots,
		"defaultRoot": defaultRoot,
	})
}

// handleAddWorkspace adds a new workspace root to workspaces.yaml.
func (s *Server) handleAddWorkspace(w http.ResponseWriter, r *http.Request) {
	if s.fs == nil || s.fs.Workspaces == nil {
		jsonError(w, http.StatusInternalServerError, "workspace manager not initialized")
		return
	}

	root, ok := decodeJSON[appfs.WorkspaceRoot](w, r, maxJSONBodyBytes)
	if !ok {
		return
	}

	serverTarget := r.URL.Query().Get("server")
	if serverTarget == "" {
		serverTarget = r.Header.Get("X-Remote-Target")
	}
	if strings.TrimSpace(root.Server) == "" {
		root.Server = serverTarget
	}

	root.ID = strings.TrimSpace(root.ID)
	root.Path = strings.TrimSpace(root.Path)
	if root.ID == "" || root.Path == "" {
		jsonError(w, http.StatusBadRequest, "id and path are required")
		return
	}

	if err := s.fs.Workspaces.Add(root); err != nil {
		jsonError(w, http.StatusBadRequest, err.Error())
		return
	}

	created, _ := s.fs.Workspaces.Get(root.ID)
	jsonResponse(w, http.StatusCreated, created)
}

// handleUpdateWorkspace updates an existing workspace root.
func (s *Server) handleUpdateWorkspace(w http.ResponseWriter, r *http.Request) {
	if s.fs == nil || s.fs.Workspaces == nil {
		jsonError(w, http.StatusInternalServerError, "workspace manager not initialized")
		return
	}

	id := r.PathValue("id")
	if id == "" {
		jsonError(w, http.StatusBadRequest, "workspace id parameter is required")
		return
	}

	root, ok := decodeJSON[appfs.WorkspaceRoot](w, r, maxJSONBodyBytes)
	if !ok {
		return
	}
	root.ID = id

	if err := s.fs.Workspaces.Update(root); err != nil {
		jsonError(w, http.StatusBadRequest, err.Error())
		return
	}

	updated, _ := s.fs.Workspaces.Get(id)
	jsonResponse(w, http.StatusOK, updated)
}

// handleDeleteWorkspace removes a workspace root from workspaces.yaml.
func (s *Server) handleDeleteWorkspace(w http.ResponseWriter, r *http.Request) {
	if s.fs == nil || s.fs.Workspaces == nil {
		jsonError(w, http.StatusInternalServerError, "workspace manager not initialized")
		return
	}

	id := r.PathValue("id")
	if id == "" {
		jsonError(w, http.StatusBadRequest, "workspace id parameter is required")
		return
	}

	if err := s.fs.Workspaces.Delete(id); err != nil {
		jsonError(w, http.StatusBadRequest, err.Error())
		return
	}

	jsonResponse(w, http.StatusOK, map[string]string{
		"status": "deleted",
		"id":     id,
	})
}

// handleReloadWorkspaces forces a reload of workspaces.yaml from disk.
func (s *Server) handleReloadWorkspaces(w http.ResponseWriter, r *http.Request) {
	if s.fs == nil || s.fs.Workspaces == nil {
		jsonError(w, http.StatusInternalServerError, "workspace manager not initialized")
		return
	}

	if err := s.fs.Workspaces.Reload(); err != nil {
		jsonError(w, http.StatusInternalServerError, "failed to reload workspaces: "+err.Error())
		return
	}

	jsonResponse(w, http.StatusOK, map[string]any{
		"status":      "reloaded",
		"workspaces":  s.fs.Workspaces.List(),
		"defaultRoot": s.fs.Workspaces.DefaultRoot(),
	})
}

var workspaceIDCleanupRe = regexp.MustCompile(`[^a-zA-Z0-9_-]+`)

func sanitizeWorkspaceSlug(raw string) string {
	s := workspaceIDCleanupRe.ReplaceAllString(strings.ToLower(strings.TrimSpace(raw)), "-")
	return strings.Trim(s, "-_")
}

// syncAgentRootsToWorkspaces materializes entries in workspaces.yaml for each path in srv.Connection.Agent.Roots.
func (s *Server) syncAgentRootsToWorkspaces(srv fleet.ServerNode) {
	if s.fs == nil || s.fs.Workspaces == nil || srv.Connection.Agent == nil || !srv.Connection.Agent.Enabled {
		return
	}
	agentURL := strings.TrimRight(strings.TrimSpace(srv.Connection.Agent.URL), "/")
	if agentURL == "" || len(srv.Connection.Agent.Roots) == 0 {
		return
	}

	existingPaths := make(map[string]bool)
	for _, w := range s.fs.Workspaces.List() {
		if strings.EqualFold(strings.TrimRight(strings.TrimSpace(w.Server), "/"), agentURL) {
			p := filepath.ToSlash(strings.TrimSpace(w.Path))
			if p != "/" {
				p = strings.TrimRight(p, "/")
			}
			if p != "" {
				existingPaths[p] = true
			}
		}
	}

	srvSlug := sanitizeWorkspaceSlug(srv.ID)
	if srvSlug == "" {
		srvSlug = "remote"
	}

	for idx, rawRoot := range srv.Connection.Agent.Roots {
		cleanPath := filepath.ToSlash(strings.TrimSpace(rawRoot))
		if cleanPath == "" {
			continue
		}
		if cleanPath != "/" {
			cleanPath = strings.TrimRight(cleanPath, "/")
			if cleanPath == "" {
				cleanPath = "/"
			}
		}
		if existingPaths[cleanPath] {
			continue
		}

		name := "Root (/)"
		pathSlug := "root"
		if cleanPath != "/" {
			name = path.Base(cleanPath)
			if s := sanitizeWorkspaceSlug(cleanPath); s != "" {
				pathSlug = s
			}
		}

		baseID := srvSlug + "-" + pathSlug
		if len(baseID) > 56 {
			baseID = strings.TrimRight(baseID[:56], "-_")
		}
		if baseID == "" {
			baseID = "ws"
		}

		wsID := baseID
		suffix := 2
		for {
			if _, exists := s.fs.Workspaces.Get(wsID); !exists {
				break
			}
			wsID = fmt.Sprintf("%s-%d", baseID, suffix)
			suffix++
		}

		if err := s.fs.Workspaces.Add(appfs.WorkspaceRoot{
			ID:     wsID,
			Name:   name,
			Path:   cleanPath,
			Icon:   "server",
			Server: agentURL,
			Order:  idx + 1,
		}); err == nil {
			existingPaths[cleanPath] = true
		}
	}
}
