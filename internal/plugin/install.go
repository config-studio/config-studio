package plugin

import (
	"archive/zip"
	"bytes"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"time"

	"config-studio/internal/cspkg"
	"config-studio/internal/apperr"
	"config-studio/internal/fsutil"
)

var validPluginIDRegex = regexp.MustCompile(`^[a-zA-Z0-9_-]{1,64}$`)

// InspectOptions configures optional checksum verification during plugin inspection.
type InspectOptions struct {
	ExpectedSHA256  string
	RequireChecksum bool
}

// InspectZip extracts a zip or cspkg archive and inspects its manifest.
func (m *Manager) InspectZip(r io.Reader, size int64, sourceURL string) (*PendingInstall, error) {
	return m.InspectZipWithOptions(r, size, sourceURL, InspectOptions{})
}

// InspectZipWithOptions extracts a zip or cspkg archive, verifies SHA-256 if configured, and inspects its manifest.
func (m *Manager) InspectZipWithOptions(r io.Reader, size int64, sourceURL string, opts InspectOptions) (*PendingInstall, error) {
	const maxArchiveSize = 50 * 1024 * 1024
	lr := io.LimitReader(r, maxArchiveSize+1)
	data, err := io.ReadAll(lr)
	if err != nil {
		return nil, err
	}
	if len(data) > maxArchiveSize {
		return nil, apperr.New("plugin", apperr.CodePayloadTooLarge, "archive exceeds maximum allowed size of 50MB")
	}

	sum := sha256.Sum256(data)
	actualHex := hex.EncodeToString(sum[:])
	expected := strings.TrimSpace(opts.ExpectedSHA256)
	checksumVerified := false

	if expected != "" {
		if !strings.EqualFold(actualHex, expected) {
			return nil, apperr.New("plugin", apperr.CodeForbidden, fmt.Sprintf("security violation: package SHA-256 mismatch (expected %s, got %s)", expected, actualHex))
		}
		checksumVerified = true
	} else if opts.RequireChecksum {
		return nil, apperr.New("plugin", apperr.CodeForbidden, "security violation: official package is missing required SHA-256 checksum")
	}

	// Create a temporary extraction directory
	tmpDir, err := os.MkdirTemp("", "cs-plugin-inspect-*")
	if err != nil {
		return nil, err
	}

	var packageFilePath string
	// Check if this is a .cspkg binary package format
	if len(data) >= 4 && data[0] == 'C' && data[1] == 'S' && data[2] == 'P' && data[3] == 'K' {
		packageFilePath = filepath.Join(tmpDir, "package.cspkg")
		_ = os.WriteFile(packageFilePath, data, 0644)
		if _, err := cspkg.UnpackBytes(data, tmpDir); err != nil {
			_ = os.RemoveAll(tmpDir)
			return nil, fmt.Errorf("invalid cspkg package: %w", err)
		}
	} else {
		zipReader, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
		if err != nil {
			_ = os.RemoveAll(tmpDir)
			return nil, fmt.Errorf("invalid archive: %w", err)
		}

		// Extract files with zip-slip safety check
		for _, f := range zipReader.File {
			if f.Mode()&os.ModeSymlink != 0 {
				_ = os.RemoveAll(tmpDir)
				return nil, fmt.Errorf("security violation: symlinks not permitted in archive: %s", f.Name)
			}

			cleanPath := filepath.Clean(f.Name)
			if strings.HasPrefix(cleanPath, "..") || strings.Contains(cleanPath, ":") ||
				filepath.IsAbs(cleanPath) || filepath.VolumeName(cleanPath) != "" {
				_ = os.RemoveAll(tmpDir)
				return nil, fmt.Errorf("insecure path in archive: %s", f.Name)
			}

			targetPath := filepath.Join(tmpDir, cleanPath)
			rel, err := filepath.Rel(tmpDir, targetPath)
			if err != nil || strings.HasPrefix(rel, "..") || rel == ".." {
				_ = os.RemoveAll(tmpDir)
				return nil, fmt.Errorf("insecure path in archive: %s", f.Name)
			}

			if f.FileInfo().IsDir() {
				_ = os.MkdirAll(targetPath, 0755)
				continue
			}

			if err := os.MkdirAll(filepath.Dir(targetPath), 0755); err != nil {
				_ = os.RemoveAll(tmpDir)
				return nil, err
			}

			outFile, err := os.OpenFile(targetPath, os.O_WRONLY|os.O_CREATE|os.O_TRUNC, f.Mode()&0755)
			if err != nil {
				_ = os.RemoveAll(tmpDir)
				return nil, err
			}

			rc, err := f.Open()
			if err != nil {
				outFile.Close()
				_ = os.RemoveAll(tmpDir)
				return nil, err
			}

			const maxFileSize = 50 * 1024 * 1024
			n, err := io.Copy(outFile, io.LimitReader(rc, maxFileSize+1))
			rc.Close()
			outFile.Close()
			if err != nil {
				_ = os.RemoveAll(tmpDir)
				return nil, err
			}
			if n > maxFileSize {
				_ = os.RemoveAll(tmpDir)
				return nil, fmt.Errorf("security violation: file %q exceeds maximum uncompressed size of 50MB", f.Name)
			}
		}
	}

	// Locate plugin.json in extracted files
	var manifestPath string
	_ = filepath.Walk(tmpDir, func(path string, info os.FileInfo, err error) error {
		if err == nil && !info.IsDir() && filepath.Base(path) == "plugin.json" {
			manifestPath = path
			return io.EOF
		}
		return nil
	})

	if manifestPath == "" {
		_ = os.RemoveAll(tmpDir)
		return nil, errors.New("archive does not contain a plugin.json manifest")
	}

	manifestBytes, err := os.ReadFile(manifestPath)
	if err != nil {
		_ = os.RemoveAll(tmpDir)
		return nil, err
	}

	var manifest Manifest
	if err := json.Unmarshal(manifestBytes, &manifest); err != nil {
		_ = os.RemoveAll(tmpDir)
		return nil, fmt.Errorf("invalid plugin.json: %w", err)
	}

	if manifest.ID == "" {
		_ = os.RemoveAll(tmpDir)
		return nil, errors.New("plugin.json is missing 'id' field")
	}
	if !validPluginIDRegex.MatchString(manifest.ID) {
		_ = os.RemoveAll(tmpDir)
		return nil, fmt.Errorf("invalid plugin id %q: must contain only letters, numbers, underscores and dashes (max 64 chars)", manifest.ID)
	}

	pluginDir := filepath.Dir(manifestPath)
	enrichManifestLocales(&manifest, pluginDir)

	// Determine if official:
	// If a sourceURL is provided, it MUST originate from an official GitHub repository.
	// If installed locally without URL, author must be an official team name.
	isOfficial := false
	authorLower := strings.ToLower(manifest.Author)
	isOfficialAuthor := authorLower == "configstudio" || authorLower == "config studio" || authorLower == "config studio team"

	sourceLower := strings.ToLower(strings.TrimSpace(sourceURL))
	isOfficialURL := strings.HasPrefix(sourceLower, "https://github.com/config-studio/") || strings.HasPrefix(sourceLower, "https://github.com/edvardbaldanov/config-studio-")

	if sourceURL != "" {
		isOfficial = isOfficialURL
	} else {
		isOfficial = isOfficialAuthor
	}

	tempKey := generateTempKey()
	pending := &PendingInstall{
		TempKey:          tempKey,
		Manifest:         manifest,
		IsOfficial:       isOfficial,
		SHA256:           actualHex,
		ChecksumVerified: checksumVerified,
		DependencyIssues: m.CheckDependencies(manifest),
		TempDir:          tmpDir,
		PluginDir:        pluginDir,
		PackageFile:      packageFilePath,
		CreatedAt:        time.Now(),
	}

	m.mu.Lock()
	m.cleanupPendingInstallsLocked()
	m.pendingInstalls[tempKey] = pending
	m.mu.Unlock()

	return pending, nil
}

// InspectURL downloads a zip, .cspkg package, or GitHub repo and inspects its manifest.
func (m *Manager) InspectURL(rawURL string) (*PendingInstall, error) {
	return m.InspectURLWithOptions(rawURL, InspectOptions{})
}

func isValidSHA256Hex(s string) bool {
	if len(s) != 64 {
		return false
	}
	_, err := hex.DecodeString(s)
	return err == nil
}

func fetchCompanionSHA256(downloadURL string) string {
	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Get(downloadURL + ".sha256")
	if err != nil {
		return ""
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return ""
	}
	body, err := io.ReadAll(io.LimitReader(resp.Body, 4096))
	if err != nil {
		return ""
	}
	fields := strings.Fields(string(body))
	if len(fields) > 0 && isValidSHA256Hex(fields[0]) {
		return strings.ToLower(fields[0])
	}
	return ""
}

// InspectURLWithOptions downloads a zip, .cspkg package, or GitHub repo and inspects its manifest with SHA-256 verification.
func (m *Manager) InspectURLWithOptions(rawURL string, opts InspectOptions) (*PendingInstall, error) {
	rawURL = strings.TrimSpace(rawURL)
	if rawURL == "" {
		return nil, errors.New("URL is required")
	}

	downloadURL := rawURL
	lowerURL := strings.ToLower(downloadURL)

	// Only transform repository root URLs into zip archive URLs if not already a package
	isDirectArchive := strings.HasSuffix(lowerURL, ".zip") || strings.HasSuffix(lowerURL, ".cspkg")
	isReleaseAsset := strings.Contains(lowerURL, "/releases/download/") || strings.Contains(lowerURL, "/archive/")
	isRawContent := strings.Contains(lowerURL, "raw.githubusercontent.com")

	if strings.Contains(downloadURL, "github.com/") && !isDirectArchive && !isReleaseAsset && !isRawContent {
		clean := strings.TrimSuffix(downloadURL, ".git")
		clean = strings.TrimSuffix(clean, "/")
		downloadURL = clean + "/archive/refs/heads/main.zip"
	}

	if strings.TrimSpace(opts.ExpectedSHA256) == "" && strings.HasSuffix(strings.ToLower(downloadURL), ".cspkg") {
		if companion := fetchCompanionSHA256(downloadURL); companion != "" {
			opts.ExpectedSHA256 = companion
		}
	}

	client := &http.Client{Timeout: 60 * time.Second}
	resp, err := client.Get(downloadURL)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch plugin from URL: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusNotFound && strings.Contains(downloadURL, "/refs/heads/main.zip") {
		masterURL := strings.Replace(downloadURL, "/refs/heads/main.zip", "/refs/heads/master.zip", 1)
		resp2, err2 := client.Get(masterURL)
		if err2 == nil && resp2.StatusCode == http.StatusOK {
			defer resp2.Body.Close()
			return m.InspectZipWithOptions(resp2.Body, resp2.ContentLength, rawURL, opts)
		}
	}

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("download failed with HTTP %d: %s", resp.StatusCode, resp.Status)
	}

	return m.InspectZipWithOptions(resp.Body, resp.ContentLength, rawURL, opts)
}

// ConfirmInstall finalizes plugin installation after user consent.
func (m *Manager) ConfirmInstall(tempKey string) (*Plugin, error) {
	m.mu.Lock()
	pending, ok := m.pendingInstalls[tempKey]
	if !ok {
		m.mu.Unlock()
		return nil, fmt.Errorf("pending installation %q not found or expired", tempKey)
	}
	delete(m.pendingInstalls, tempKey)
	m.mu.Unlock()

	defer os.RemoveAll(pending.TempDir)

	if !validPluginIDRegex.MatchString(pending.Manifest.ID) {
		return nil, fmt.Errorf("invalid plugin id %q", pending.Manifest.ID)
	}

	destPackage := filepath.Join(m.pluginsDir, pending.Manifest.ID+".cspkg")
	destDir := filepath.Join(m.pluginsDir, pending.Manifest.ID)

	// Clean up any old duplicate directory or package
	_ = os.Remove(destPackage)
	_ = os.RemoveAll(destDir)

	if pending.PackageFile != "" {
		if err := fsutil.CopyFile(pending.PackageFile, destPackage); err != nil {
			return nil, fmt.Errorf("failed to save plugin package: %w", err)
		}
	} else {
		// Automatically pack into single-file .cspkg
		if _, err := cspkg.Pack(pending.PluginDir, destPackage); err != nil {
			return nil, fmt.Errorf("failed to pack plugin: %w", err)
		}
	}

	m.mu.Lock()
	m.state[pending.Manifest.ID] = true
	_ = m.saveState()
	m.mu.Unlock()

	return m.GetPlugin(pending.Manifest.ID)
}

// CancelInstall discards an inspected pending plugin.
func (m *Manager) CancelInstall(tempKey string) error {
	m.mu.Lock()
	pending, ok := m.pendingInstalls[tempKey]
	if ok {
		delete(m.pendingInstalls, tempKey)
	}
	m.mu.Unlock()

	if pending != nil && pending.TempDir != "" {
		_ = os.RemoveAll(pending.TempDir)
	}
	return nil
}

func (m *Manager) cleanupPendingInstallsLocked() {
	now := time.Now()
	for k, p := range m.pendingInstalls {
		if now.Sub(p.CreatedAt) > 15*time.Minute {
			_ = os.RemoveAll(p.TempDir)
			delete(m.pendingInstalls, k)
		}
	}
}

func generateTempKey() string {
	b := make([]byte, 16)
	_, err := rand.Read(b)
	if err != nil {
		return fmt.Sprintf("tmp_%d", time.Now().UnixNano())
	}
	return hex.EncodeToString(b)
}

// InstallFromZip extracts a zip archive and registers the plugin directly.
func (m *Manager) InstallFromZip(r io.Reader, size int64) (*Plugin, error) {
	pending, err := m.InspectZip(r, size, "")
	if err != nil {
		return nil, err
	}
	return m.ConfirmInstall(pending.TempKey)
}

// InstallFromURL downloads a zip or GitHub repo and installs it directly.
func (m *Manager) InstallFromURL(rawURL string) (*Plugin, error) {
	return m.InstallFromURLWithOptions(rawURL, InspectOptions{})
}

// InstallFromURLWithOptions downloads a zip, .cspkg, or GitHub repo, verifies SHA-256 if configured, and installs it.
func (m *Manager) InstallFromURLWithOptions(rawURL string, opts InspectOptions) (*Plugin, error) {
	pending, err := m.InspectURLWithOptions(rawURL, opts)
	if err != nil {
		return nil, err
	}
	return m.ConfirmInstall(pending.TempKey)
}
