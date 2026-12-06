package config

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestLoadMigratesPlaintextPasswordToBcrypt(t *testing.T) {
	dir := t.TempDir()
	yamlContent := "app_title: Test\nauth_enabled: true\nauth_user: admin\nauth_pass: plaintext123\n"
	if err := os.WriteFile(filepath.Join(dir, "settings.yaml"), []byte(yamlContent), 0644); err != nil {
		t.Fatalf("failed to write settings.yaml: %v", err)
	}

	mgr, err := NewManager(dir)
	if err != nil {
		t.Fatalf("NewManager failed: %v", err)
	}

	if !mgr.CheckAuth("admin", "plaintext123") {
		t.Fatalf("expected CheckAuth to succeed after bcrypt migration")
	}
	if !mgr.CheckPass("plaintext123") {
		t.Fatalf("expected CheckPass to succeed after bcrypt migration")
	}
	if mgr.CheckAuth("admin", "wrong") {
		t.Fatalf("expected CheckAuth to reject wrong password")
	}

	got := mgr.Get()
	if !got.HasAuthPass {
		t.Fatalf("expected HasAuthPass=true")
	}
	if got.AuthPass != "" {
		t.Fatalf("expected AuthPass to be redacted in Get()")
	}

	savedBytes, err := os.ReadFile(filepath.Join(dir, "settings.yaml"))
	if err != nil {
		t.Fatalf("failed to read migrated settings.yaml: %v", err)
	}
	saved := string(savedBytes)
	if strings.Contains(saved, "plaintext123") {
		t.Fatalf("expected plaintext password to be replaced with bcrypt hash in settings.yaml")
	}
	if !strings.Contains(saved, "$2a$") && !strings.Contains(saved, "$2b$") {
		t.Fatalf("expected bcrypt hash prefix in settings.yaml, got:\n%s", saved)
	}
}

func TestLoginParticlesDefaultFallbackAndExplicitFalse(t *testing.T) {
	dir := t.TempDir()
	yamlContent := "app_title: Legacy\nauth_enabled: true\n"
	if err := os.WriteFile(filepath.Join(dir, "settings.yaml"), []byte(yamlContent), 0644); err != nil {
		t.Fatalf("failed to write settings.yaml: %v", err)
	}

	mgr, err := NewManager(dir)
	if err != nil {
		t.Fatalf("NewManager failed: %v", err)
	}
	if !mgr.Get().LoginParticlesEnabled {
		t.Fatalf("expected LoginParticlesEnabled=true for legacy settings.yaml without field")
	}

	updated := mgr.Get()
	updated.LoginParticlesEnabled = false
	if err := mgr.Update(updated); err != nil {
		t.Fatalf("Update failed: %v", err)
	}

	reloaded, err := NewManager(dir)
	if err != nil {
		t.Fatalf("reload NewManager failed: %v", err)
	}
	if reloaded.Get().LoginParticlesEnabled {
		t.Fatalf("expected explicit LoginParticlesEnabled=false to persist across reload")
	}
}
