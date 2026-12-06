package plugin

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"config-studio/internal/cspkg"
)

func buildTestCSPKG(t *testing.T) []byte {
	t.Helper()
	srcDir := t.TempDir()
	manifest := `{"id":"test-sha","name":"Test SHA","version":"1.0.0","description":"sha test","entry":"main.js"}`
	if err := os.WriteFile(filepath.Join(srcDir, "plugin.json"), []byte(manifest), 0644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(srcDir, "main.js"), []byte("console.log('ok');"), 0644); err != nil {
		t.Fatal(err)
	}
	pkgPath := filepath.Join(t.TempDir(), "test-sha.cspkg")
	if _, err := cspkg.Pack(srcDir, pkgPath); err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(pkgPath)
	if err != nil {
		t.Fatal(err)
	}
	return data
}

func buildTestZIP(t *testing.T) []byte {
	t.Helper()
	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)
	w1, _ := zw.Create("plugin.json")
	_, _ = w1.Write([]byte(`{"id":"test-zip","name":"Test ZIP","version":"1.0.0","description":"zip test","entry":"main.js"}`))
	w2, _ := zw.Create("main.js")
	_, _ = w2.Write([]byte("console.log('zip');"))
	_ = zw.Close()
	return buf.Bytes()
}

func TestInspectZipWithSHA256(t *testing.T) {
	mgr, err := NewManager(t.TempDir(), nil)
	if err != nil {
		t.Fatal(err)
	}
	data := buildTestCSPKG(t)
	sum := sha256.Sum256(data)
	expected := hex.EncodeToString(sum[:])

	pending, err := mgr.InspectZipWithOptions(bytes.NewReader(data), int64(len(data)), "", InspectOptions{
		ExpectedSHA256:  expected,
		RequireChecksum: true,
	})
	if err != nil {
		t.Fatalf("expected valid sha256 inspection to succeed, got: %v", err)
	}
	if !pending.ChecksumVerified || pending.SHA256 != expected {
		t.Fatalf("unexpected checksum state: verified=%v sha=%s", pending.ChecksumVerified, pending.SHA256)
	}
	_ = mgr.CancelInstall(pending.TempKey)

	// Tamper 1 byte -> must fail with security violation
	tampered := append([]byte(nil), data...)
	tampered[len(tampered)-1] ^= 0xff
	if _, err := mgr.InspectZipWithOptions(bytes.NewReader(tampered), int64(len(tampered)), "", InspectOptions{
		ExpectedSHA256: expected,
	}); err == nil || !strings.Contains(err.Error(), "security violation") {
		t.Fatalf("expected security violation on tampered package, got: %v", err)
	}
}

func TestInspectURLCompanionSHA256AndUnverifiedZip(t *testing.T) {
	mgr, err := NewManager(t.TempDir(), nil)
	if err != nil {
		t.Fatal(err)
	}
	pkgData := buildTestCSPKG(t)
	sum := sha256.Sum256(pkgData)
	expected := hex.EncodeToString(sum[:])
	zipData := buildTestZIP(t)

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/test-sha.cspkg":
			_, _ = w.Write(pkgData)
		case "/test-sha.cspkg.sha256":
			_, _ = w.Write([]byte(expected + "  test-sha.cspkg\n"))
		case "/custom.zip":
			_, _ = w.Write(zipData)
		default:
			http.NotFound(w, r)
		}
	}))
	defer srv.Close()

	pending, err := mgr.InspectURLWithOptions(srv.URL+"/test-sha.cspkg", InspectOptions{})
	if err != nil {
		t.Fatalf("InspectURLWithOptions cspkg failed: %v", err)
	}
	if !pending.ChecksumVerified || pending.SHA256 != expected {
		t.Fatalf("expected companion sha256 auto-verification, got verified=%v sha=%s", pending.ChecksumVerified, pending.SHA256)
	}
	_ = mgr.CancelInstall(pending.TempKey)

	zipPending, err := mgr.InspectURLWithOptions(srv.URL+"/custom.zip", InspectOptions{})
	if err != nil {
		t.Fatalf("InspectURLWithOptions custom.zip failed: %v", err)
	}
	if zipPending.ChecksumVerified {
		t.Fatalf("expected ChecksumVerified=false for custom zip without .sha256")
	}
	_ = mgr.CancelInstall(zipPending.TempKey)
}
