package plugin

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"config-studio/internal/cspkg"
)

// PluginStore defines the public plugin manager contract for HTTP, WS, and Wails adapters.
type PluginStore interface {
	ListPlugins() ([]Plugin, error)
	GetPlugin(id string) (*Plugin, error)
	TogglePlugin(id string, enabled bool) error
	DeletePlugin(id string) error
	CheckDependencies(manifest Manifest) []DependencyIssue
	GetPluginSettings(id string) (map[string]any, error)
	SavePluginSettings(id string, settings map[string]any) error
}

type Manager struct {
	pluginsDir      string
	settingsDir     string
	runner          *Runner
	sources         *SourcesManager
	mu              sync.RWMutex
	state           map[string]bool // pluginId -> enabled
	pendingInstalls map[string]*PendingInstall
}

func NewManager(dataDir string, runner *Runner) (*Manager, error) {
	pluginsDir := filepath.Join(dataDir, "plugins")
	if err := os.MkdirAll(pluginsDir, 0755); err != nil {
		return nil, fmt.Errorf("failed to create plugins directory: %w", err)
	}

	settingsDir := filepath.Join(dataDir, "plugin-settings")
	if err := os.MkdirAll(settingsDir, 0755); err != nil {
		return nil, fmt.Errorf("failed to create plugin-settings directory: %w", err)
	}

	sm, err := NewSourcesManager(pluginsDir)
	if err != nil {
		return nil, fmt.Errorf("failed to initialize sources manager: %w", err)
	}

	m := &Manager{
		pluginsDir:      pluginsDir,
		settingsDir:     settingsDir,
		runner:          runner,
		sources:         sm,
		state:           make(map[string]bool),
		pendingInstalls: make(map[string]*PendingInstall),
	}

	m.loadState()

	return m, nil
}

func (m *Manager) Sources() *SourcesManager {
	return m.sources
}

// ListPlugins scans the plugins directory and returns all installed plugins.
func (m *Manager) ListPlugins() ([]Plugin, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()
	return m.listPluginsLocked()
}

func (m *Manager) listPluginsLocked() ([]Plugin, error) {
	entries, err := os.ReadDir(m.pluginsDir)
	if err != nil {
		return nil, err
	}

	var plugins []Plugin
	seen := make(map[string]bool)

	// 1. Scan single-file .cspkg packages
	for _, entry := range entries {
		if !entry.IsDir() && strings.HasSuffix(strings.ToLower(entry.Name()), ".cspkg") {
			pkgPath := filepath.Join(m.pluginsDir, entry.Name())
			p, err := m.loadPluginFromCSPKG(pkgPath)
			if err == nil && p != nil {
				plugins = append(plugins, *p)
				seen[p.ID] = true
			}
		}
	}

	// 2. Scan directories (for local development or unpacked folders)
	for _, entry := range entries {
		if !entry.IsDir() {
			continue
		}
		if seen[entry.Name()] {
			continue
		}
		pDir := filepath.Join(m.pluginsDir, entry.Name())
		manifestPath := filepath.Join(pDir, "plugin.json")
		if _, err := os.Stat(manifestPath); err != nil {
			continue
		}

		manifestData, err := os.ReadFile(manifestPath)
		if err != nil {
			continue
		}

		var manifest Manifest
		if err := json.Unmarshal(manifestData, &manifest); err != nil {
			continue
		}

		if manifest.ID == "" {
			manifest.ID = entry.Name()
		}

		enrichManifestLocales(&manifest, pDir)

		enabled, ok := m.state[manifest.ID]
		if !ok {
			enabled = true // default enabled
		}

		info, _ := entry.Info()
		var installedAt time.Time
		if info != nil {
			installedAt = info.ModTime()
		} else {
			installedAt = time.Now()
		}

		plugins = append(plugins, Plugin{
			Manifest:    manifest,
			Enabled:     enabled,
			Dir:         pDir,
			InstalledAt: installedAt,
			Builtin:     false,
		})
		seen[manifest.ID] = true
	}

	// Calculate active dependents for each plugin
	dependentsMap := make(map[string][]string)
	for _, p := range plugins {
		if !p.Enabled {
			continue
		}
		for depID := range p.Dependencies {
			dependentsMap[depID] = append(dependentsMap[depID], p.ID)
		}
	}
	for i := range plugins {
		plugins[i].Dependents = dependentsMap[plugins[i].ID]
	}

	return plugins, nil
}

func (m *Manager) loadPluginFromCSPKG(pkgPath string) (*Plugin, error) {
	info, err := cspkg.Inspect(pkgPath)
	if err != nil {
		return nil, err
	}

	var manifest Manifest
	if err := json.Unmarshal(info.Manifest, &manifest); err != nil {
		return nil, fmt.Errorf("invalid manifest in %s: %w", pkgPath, err)
	}

	if manifest.ID == "" {
		base := filepath.Base(pkgPath)
		manifest.ID = strings.TrimSuffix(base, filepath.Ext(base))
	}

	enrichManifestLocalesFromCSPKG(&manifest, pkgPath)

	stat, _ := os.Stat(pkgPath)
	installedAt := time.Now()
	if stat != nil {
		installedAt = stat.ModTime()
	}

	enabled, ok := m.state[manifest.ID]
	if !ok {
		enabled = true // default enabled
	}

	return &Plugin{
		Manifest:    manifest,
		Enabled:     enabled,
		PackageFile: pkgPath,
		InstalledAt: installedAt,
		Builtin:     false,
	}, nil
}

func (m *Manager) getPluginLocked(id string) (*Plugin, error) {
	plugins, err := m.listPluginsLocked()
	if err != nil {
		return nil, err
	}
	for _, p := range plugins {
		if p.ID == id {
			return &p, nil
		}
	}
	return nil, fmt.Errorf("plugin %s not found", id)
}



// ServeFile safely serves plugin asset files (JS, CSS, images).
func (m *Manager) ServeFile(w http.ResponseWriter, r *http.Request, pluginID, relPath string) {
	p, err := m.GetPlugin(pluginID)
	if err != nil {
		http.NotFound(w, r)
		return
	}

	cleanRel := filepath.ToSlash(filepath.Clean(strings.TrimPrefix(relPath, "/")))
	if strings.HasPrefix(cleanRel, "..") || strings.Contains(cleanRel, ":") || filepath.IsAbs(cleanRel) || filepath.VolumeName(cleanRel) != "" {
		http.Error(w, "Forbidden", http.StatusForbidden)
		return
	}

	// Set appropriate Content-Type
	switch filepath.Ext(cleanRel) {
	case ".js", ".mjs":
		w.Header().Set("Content-Type", "application/javascript; charset=utf-8")
	case ".css":
		w.Header().Set("Content-Type", "text/css; charset=utf-8")
	case ".json":
		w.Header().Set("Content-Type", "application/json")
	case ".svg":
		w.Header().Set("Content-Type", "image/svg+xml")
	case ".png":
		w.Header().Set("Content-Type", "image/png")
	}

	w.Header().Set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
	w.Header().Set("Pragma", "no-cache")
	w.Header().Set("Expires", "0")

	if p.PackageFile != "" {
		data, err := cspkg.ReadFile(p.PackageFile, cleanRel)
		if err != nil {
			http.NotFound(w, r)
			return
		}
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(data)
		return
	}

	realDir, err := filepath.EvalSymlinks(p.Dir)
	if err != nil {
		realDir = filepath.Clean(p.Dir)
	}

	target := filepath.Join(p.Dir, cleanRel)
	realTarget, err := filepath.EvalSymlinks(target)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	relCheck, err := filepath.Rel(realDir, realTarget)
	if err != nil || relCheck == ".." || strings.HasPrefix(relCheck, ".."+string(filepath.Separator)) {
		http.Error(w, "Forbidden", http.StatusForbidden)
		return
	}

	info, err := os.Stat(realTarget)
	if err != nil || info.IsDir() {
		http.NotFound(w, r)
		return
	}
	http.ServeFile(w, r, realTarget)
}
