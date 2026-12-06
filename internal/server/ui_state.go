package server

import (
	"encoding/json"
	"net/http"
	"os"
	"path/filepath"

	"config-studio/internal/fsutil"
)

type UIStateTab struct {
	Root string `json:"root"`
	Path string `json:"path"`
}

type UIStateRecentFile struct {
	Name     string `json:"name"`
	Root     string `json:"root"`
	Path     string `json:"path"`
	OpenedAt string `json:"openedAt"`
}

type UIState struct {
	OpenTabs     []UIStateTab        `json:"openTabs"`
	ActiveTabKey string              `json:"activeTabKey"`
	RecentFiles  []UIStateRecentFile `json:"recentFiles"`
}

const maxRecentFiles = 10

func (s *Server) uiStatePath() string {
	if s.config == nil {
		return ""
	}
	return filepath.Join(s.config.DataDir(), "ui_state.json")
}

func defaultUIState() UIState {
	return UIState{
		OpenTabs:    []UIStateTab{},
		RecentFiles: []UIStateRecentFile{},
	}
}

func (s *Server) handleGetUIState(w http.ResponseWriter, r *http.Request) {
	path := s.uiStatePath()
	if path == "" {
		jsonResponse(w, http.StatusOK, defaultUIState())
		return
	}

	s.uiStateMu.Lock()
	data, err := os.ReadFile(path)
	s.uiStateMu.Unlock()

	if err != nil {
		if os.IsNotExist(err) {
			jsonResponse(w, http.StatusOK, defaultUIState())
			return
		}
		jsonError(w, http.StatusInternalServerError, "failed to read ui state: "+err.Error())
		return
	}

	state := defaultUIState()
	if err := json.Unmarshal(data, &state); err != nil {
		jsonResponse(w, http.StatusOK, defaultUIState())
		return
	}
	if state.OpenTabs == nil {
		state.OpenTabs = []UIStateTab{}
	}
	if state.RecentFiles == nil {
		state.RecentFiles = []UIStateRecentFile{}
	}
	jsonResponse(w, http.StatusOK, state)
}

func (s *Server) handleSaveUIState(w http.ResponseWriter, r *http.Request) {
	req, ok := decodeJSON[UIState](w, r, maxJSONBodyBytes)
	if !ok {
		return
	}

	if req.OpenTabs == nil {
		req.OpenTabs = []UIStateTab{}
	}
	if req.RecentFiles == nil {
		req.RecentFiles = []UIStateRecentFile{}
	}
	if len(req.RecentFiles) > maxRecentFiles {
		req.RecentFiles = req.RecentFiles[:maxRecentFiles]
	}

	path := s.uiStatePath()
	if path == "" {
		jsonResponse(w, http.StatusOK, req)
		return
	}

	encoded, err := json.MarshalIndent(req, "", "  ")
	if err != nil {
		jsonError(w, http.StatusInternalServerError, "failed to encode ui state: "+err.Error())
		return
	}

	s.uiStateMu.Lock()
	err = fsutil.SafeWriteFile(path, encoded, 0644)
	s.uiStateMu.Unlock()

	if err != nil {
		jsonError(w, http.StatusInternalServerError, "failed to save ui state: "+err.Error())
		return
	}
	jsonResponse(w, http.StatusOK, req)
}
