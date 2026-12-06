package config

import (
	"bytes"
	"config-studio/internal/fsutil"
	"crypto/subtle"
	"errors"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"sync"

	"golang.org/x/crypto/bcrypt"
	"gopkg.in/yaml.v3"
)

type Settings struct {
	AppTitle      string `json:"appTitle" yaml:"app_title"`
	BaseColor     string `json:"baseColor" yaml:"base_color"`
	AccentColor   string `json:"accentColor" yaml:"accent_color"`
	ThemeMode     string `json:"themeMode" yaml:"theme_mode"`
	Language      string `json:"language" yaml:"language"`
	HasCustomIcon bool   `json:"hasCustomIcon" yaml:"has_custom_icon"`
	IconMime      string `json:"iconMime" yaml:"icon_mime"`
	AuthEnabled   bool   `json:"authEnabled" yaml:"auth_enabled"`
	AuthUser      string `json:"authUser" yaml:"auth_user"`
	AuthPass      string `json:"authPass,omitempty" yaml:"auth_pass,omitempty"`
	HasAuthPass   bool   `json:"hasAuthPass" yaml:"-"`
	TrustForwardAuth       bool     `json:"trustForwardAuth" yaml:"trust_forward_auth"`
	TrustedProxies         []string `json:"trustedProxies" yaml:"trusted_proxies"`
	ApiEnabled             bool     `json:"apiEnabled" yaml:"api_enabled"`
	ApiKey                 string   `json:"apiKey,omitempty" yaml:"api_key,omitempty"`
	PluginExecUnrestricted bool     `json:"pluginExecUnrestricted" yaml:"plugin_exec_unrestricted"`
	StructureGuardEnabled  bool     `json:"structureGuardEnabled" yaml:"structure_guard_enabled"`
	CriticalPatterns       []string `json:"criticalPatterns" yaml:"critical_patterns"`
	BottomDockMode         string   `json:"bottomDockMode" yaml:"bottom_dock_mode"`
	StartupBehavior        string   `json:"startupBehavior" yaml:"startup_behavior,omitempty"`
	LoginParticlesEnabled  bool     `json:"loginParticlesEnabled" yaml:"login_particles_enabled"`
}

type Manager struct {
	dataDir string
	mu      sync.RWMutex
	current Settings
}

func DefaultSettings() Settings {
	return Settings{
		AppTitle:      "Config Studio",
		BaseColor:     "#161b22",
		AccentColor:   "#00d2b4",
		ThemeMode:     "dark",
		Language:      "ru",
		HasCustomIcon: false,
		IconMime:      "image/svg+xml",
		AuthEnabled:   false,
		AuthUser:      "admin",
		AuthPass:      "",
		TrustForwardAuth:       false,
		TrustedProxies:         []string{"127.0.0.1/32", "::1/128"},
		ApiEnabled:             false,
		ApiKey:                 "",
		PluginExecUnrestricted: false,
		StructureGuardEnabled:  true,
		CriticalPatterns:       []string{},
		BottomDockMode:         "auto",
		StartupBehavior:        "restore",
		LoginParticlesEnabled:  true,
	}
}

func isBcryptHash(s string) bool {
	return strings.HasPrefix(s, "$2a$") || strings.HasPrefix(s, "$2b$") || strings.HasPrefix(s, "$2y$")
}

func hashPassword(plain string) (string, error) {
	b, err := bcrypt.GenerateFromPassword([]byte(plain), bcrypt.DefaultCost)
	if err != nil {
		return "", err
	}
	return string(b), nil
}

func hashPasswordOrFallback(plain string) string {
	if h, err := hashPassword(plain); err == nil {
		return h
	}
	return plain
}

func verifyPassword(stored, candidate string) bool {
	if stored == "" || candidate == "" {
		return false
	}
	if isBcryptHash(stored) {
		return bcrypt.CompareHashAndPassword([]byte(stored), []byte(candidate)) == nil
	}
	return subtle.ConstantTimeCompare([]byte(stored), []byte(candidate)) == 1
}

func NewManager(dataDir string) (*Manager, error) {
	if err := os.MkdirAll(dataDir, 0755); err != nil {
		return nil, err
	}

	m := &Manager{
		dataDir: dataDir,
		current: DefaultSettings(),
	}

	if err := m.load(); err != nil {
		_ = m.save()
	}

	return m, nil
}

func (m *Manager) settingsPath() string {
	return filepath.Join(m.dataDir, "settings.yaml")
}

func (m *Manager) DataDir() string {
	return m.dataDir
}

func (m *Manager) IconPath() string {
	return filepath.Join(m.dataDir, "custom-icon")
}

func (m *Manager) load() error {
	data, err := os.ReadFile(m.settingsPath())
	if err != nil {
		return err
	}
	var s Settings
	if err := yaml.Unmarshal(data, &s); err != nil {
		return err
	}

	if s.Language == "" {
		s.Language = "ru"
	}
	if s.AuthUser == "" {
		s.AuthUser = "admin"
	}

	if _, err := os.Stat(m.IconPath()); err == nil {
		s.HasCustomIcon = true
		if s.IconMime == "" {
			s.IconMime = m.detectMime(m.IconPath())
		}
	} else {
		s.HasCustomIcon = false
	}

	if !strings.Contains(string(data), "structure_guard_enabled") {
		s.StructureGuardEnabled = true
	}
	if !strings.Contains(string(data), "login_particles_enabled") {
		s.LoginParticlesEnabled = true
	}
	if s.CriticalPatterns == nil {
		s.CriticalPatterns = []string{}
	}
	if s.StartupBehavior == "" {
		s.StartupBehavior = "restore"
	}

	migrated := false
	if s.AuthPass != "" && !isBcryptHash(s.AuthPass) {
		if hashed, err := hashPassword(s.AuthPass); err == nil {
			s.AuthPass = hashed
			migrated = true
		}
	}

	m.current = s
	if migrated {
		_ = m.save()
	}
	return nil
}

func (m *Manager) detectMime(path string) string {
	data, err := os.ReadFile(path)
	if err != nil || len(data) == 0 {
		return "image/png"
	}
	lower := strings.ToLower(string(data[:min(len(data), 512)]))
	if strings.Contains(lower, "<svg") || strings.Contains(lower, "<?xml") {
		return "image/svg+xml"
	}
	if bytes.HasPrefix(data, []byte("\x89PNG")) {
		return "image/png"
	}
	if bytes.HasPrefix(data, []byte("RIFF")) && len(data) > 12 && string(data[8:12]) == "WEBP" {
		return "image/webp"
	}
	if bytes.HasPrefix(data, []byte("\x00\x00\x01\x00")) {
		return "image/x-icon"
	}
	return "image/svg+xml"
}

func (m *Manager) save() error {
	data, err := yaml.Marshal(m.current)
	if err != nil {
		return err
	}
	header := []byte("# Config Studio Application Settings\n# You can edit this file directly or via the Web UI\n\n")
	return fsutil.SafeWriteFile(m.settingsPath(), append(header, data...), 0644)
}

func (m *Manager) Get() Settings {
	m.mu.RLock()
	defer m.mu.RUnlock()
	s := m.current
	s.HasAuthPass = m.current.AuthPass != ""
	s.AuthPass = "" // Do not leak password in GET responses
	return s
}

var svgXSSRegex = regexp.MustCompile(`(?i)(<script[\s>]|javascript:|xlink:href\s*=\s*["']javascript:|on\w+\s*=|<foreignObject)`)

func (m *Manager) CheckAuth(user, pass string) bool {
	m.mu.RLock()
	defer m.mu.RUnlock()
	userMatch := subtle.ConstantTimeCompare([]byte(m.current.AuthUser), []byte(user)) == 1
	passMatch := verifyPassword(m.current.AuthPass, pass)
	return userMatch && passMatch
}

func (m *Manager) CheckPass(pass string) bool {
	m.mu.RLock()
	defer m.mu.RUnlock()
	return verifyPassword(m.current.AuthPass, pass)
}

func (m *Manager) GetIconMime() string {
	m.mu.RLock()
	defer m.mu.RUnlock()
	if m.current.IconMime != "" {
		return m.current.IconMime
	}
	return "image/svg+xml"
}

func (m *Manager) Update(s Settings) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	if s.AppTitle != "" {
		m.current.AppTitle = s.AppTitle
	}
	if s.BaseColor != "" {
		m.current.BaseColor = s.BaseColor
	}
	if s.AccentColor != "" {
		m.current.AccentColor = s.AccentColor
	}
	if s.ThemeMode != "" {
		m.current.ThemeMode = s.ThemeMode
	}
	if s.Language != "" {
		m.current.Language = s.Language
	}
	m.current.AuthEnabled = s.AuthEnabled
	if s.AuthUser != "" {
		m.current.AuthUser = s.AuthUser
	}
	if !s.AuthEnabled {
		m.current.AuthPass = ""
	} else if s.AuthPass != "" {
		if isBcryptHash(s.AuthPass) {
			m.current.AuthPass = s.AuthPass
		} else {
			hashed, err := hashPassword(s.AuthPass)
			if err != nil {
				return err
			}
			m.current.AuthPass = hashed
		}
	}
	m.current.TrustForwardAuth = s.TrustForwardAuth
	if s.TrustedProxies != nil {
		var cleanProxies []string
		for _, raw := range s.TrustedProxies {
			for _, part := range strings.FieldsFunc(raw, func(r rune) bool {
				return r == ',' || r == ';' || r == '\n' || r == '\r' || r == ' '
			}) {
				p := strings.TrimSpace(part)
				if p != "" {
					cleanProxies = append(cleanProxies, p)
				}
			}
		}
		m.current.TrustedProxies = cleanProxies
	}
	m.current.ApiEnabled = s.ApiEnabled
	if s.ApiKey != "" {
		m.current.ApiKey = s.ApiKey
	}
	m.current.PluginExecUnrestricted = s.PluginExecUnrestricted
	m.current.StructureGuardEnabled = s.StructureGuardEnabled
	m.current.CriticalPatterns = s.CriticalPatterns
	if s.BottomDockMode != "" {
		m.current.BottomDockMode = s.BottomDockMode
	}
	if s.StartupBehavior != "" {
		m.current.StartupBehavior = s.StartupBehavior
	}
	m.current.LoginParticlesEnabled = s.LoginParticlesEnabled

	return m.save()
}

func (m *Manager) SaveIcon(src io.Reader, filename string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	data, err := io.ReadAll(src)
	if err != nil {
		return err
	}

	// Detect MIME type reliably
	mime := "image/png"
	lowerName := strings.ToLower(filename)
	lowerContent := strings.ToLower(string(data[:min(len(data), 512)]))

	if strings.HasSuffix(lowerName, ".svg") || strings.Contains(lowerContent, "<svg") || strings.Contains(lowerContent, "<?xml") {
		mime = "image/svg+xml"
		if svgXSSRegex.Match(data) {
			return errors.New("uploaded SVG icon contains active scripting or unsafe event handlers (rejected for security)")
		}
	} else if strings.HasSuffix(lowerName, ".ico") || bytes.HasPrefix(data, []byte("\x00\x00\x01\x00")) {
		mime = "image/x-icon"
	} else if strings.HasSuffix(lowerName, ".webp") || (bytes.HasPrefix(data, []byte("RIFF")) && len(data) > 12 && string(data[8:12]) == "WEBP") {
		mime = "image/webp"
	} else if bytes.HasPrefix(data, []byte("\x89PNG")) {
		mime = "image/png"
	}

	if err := fsutil.SafeWriteFile(m.IconPath(), data, 0644); err != nil {
		return err
	}

	m.current.HasCustomIcon = true
	m.current.IconMime = mime
	return m.save()
}

func (m *Manager) ResetIcon() error {
	m.mu.Lock()
	defer m.mu.Unlock()

	if err := os.Remove(m.IconPath()); err != nil && !os.IsNotExist(err) {
		return err
	}
	m.current.HasCustomIcon = false
	m.current.IconMime = "image/svg+xml"
	return m.save()
}
