package plugin

import (
	"fmt"
	"os"

	"config-studio/internal/apperr"
)

// GetActiveDependents returns IDs of active plugins that depend on the given plugin ID.
func (m *Manager) GetActiveDependents(id string) []string {
	m.mu.RLock()
	defer m.mu.RUnlock()
	return m.getActiveDependentsLocked(id)
}

func (m *Manager) getActiveDependentsLocked(id string) []string {
	plugins, err := m.listPluginsLocked()
	if err != nil {
		return nil
	}
	var dependents []string
	for _, p := range plugins {
		if !p.Enabled || p.ID == id {
			continue
		}
		for depID := range p.Dependencies {
			if depID == id {
				dependents = append(dependents, p.ID)
				break
			}
		}
	}
	return dependents
}

// CheckDependencies checks whether all dependencies (required and optional) declared by the manifest are satisfied.
func (m *Manager) CheckDependencies(manifest Manifest) []DependencyIssue {
	if len(manifest.Dependencies) == 0 && len(manifest.OptionalDependencies) == 0 {
		return nil
	}

	plugins, err := m.ListPlugins()
	if err != nil {
		plugins = []Plugin{}
	}

	installedMap := make(map[string]Plugin, len(plugins))
	for _, p := range plugins {
		installedMap[p.ID] = p
	}

	var issues []DependencyIssue
	issues = append(issues, checkDependencySet(manifest.Dependencies, installedMap, false)...)
	issues = append(issues, checkDependencySet(manifest.OptionalDependencies, installedMap, true)...)
	return issues
}

func checkDependencySet(deps map[string]string, installedMap map[string]Plugin, optional bool) []DependencyIssue {
	var issues []DependencyIssue
	for depID, constraint := range deps {
		inst, exists := installedMap[depID]
		if !exists {
			issues = append(issues, DependencyIssue{
				PluginID: depID,
				Required: constraint,
				Status:   "missing",
				Optional: optional,
			})
			continue
		}
		if !inst.Enabled {
			issues = append(issues, DependencyIssue{
				PluginID:  depID,
				Required:  constraint,
				Installed: inst.Version,
				Status:    "disabled",
				Optional:  optional,
			})
			continue
		}
		if !MatchesVersionConstraint(inst.Version, constraint) {
			issues = append(issues, DependencyIssue{
				PluginID:  depID,
				Required:  constraint,
				Installed: inst.Version,
				Status:    "incompatible",
				Optional:  optional,
			})
		}
	}
	return issues
}

// GetPlugin returns a single plugin by ID.
func (m *Manager) GetPlugin(id string) (*Plugin, error) {
	plugins, err := m.ListPlugins()
	if err != nil {
		return nil, err
	}
	for _, p := range plugins {
		if p.ID == id {
			return &p, nil
		}
	}
	return nil, apperr.New("plugin", apperr.CodeNotFound, fmt.Sprintf("plugin %s not found", id))
}

// TogglePlugin enables or disables a plugin.
func (m *Manager) TogglePlugin(id string, enabled bool) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	if !enabled {
		activeDeps := m.getActiveDependentsLocked(id)
		if len(activeDeps) > 0 {
			return &DependencyInUseError{
				PluginID:   id,
				Dependents: activeDeps,
			}
		}
	}

	m.state[id] = enabled
	if !enabled && m.runner != nil {
		m.runner.StopAllForPlugin(id)
	}
	return m.saveState()
}

// DeletePlugin removes a plugin folder completely.
func (m *Manager) DeletePlugin(id string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	activeDeps := m.getActiveDependentsLocked(id)
	if len(activeDeps) > 0 {
		return &DependencyInUseError{
			PluginID:   id,
			Dependents: activeDeps,
		}
	}

	p, err := m.getPluginLocked(id)
	if err != nil {
		return err
	}

	if m.runner != nil {
		m.runner.StopAllForPlugin(id)
	}

	if p.PackageFile != "" {
		_ = os.Remove(p.PackageFile)
	}
	if p.Dir != "" {
		_ = os.RemoveAll(p.Dir)
	}

	delete(m.state, id)
	_ = m.saveState()
	return nil
}
