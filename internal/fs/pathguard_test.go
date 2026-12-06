package fs

import (
	"path/filepath"
	"testing"
)

func TestResolveLexicalPath(t *testing.T) {
	root := filepath.Clean("/var/configs")

	p, err := ResolveLexicalPath(root, "nginx/sites-enabled/default.conf")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if p != filepath.Join(root, "nginx", "sites-enabled", "default.conf") {
		t.Fatalf("unexpected path: %s", p)
	}

	bad := []string{
		"../etc/passwd",
		"sub/../../etc/shadow",
		"C:\\Windows\\System32",
		"foo\x00bar",
	}
	for _, rel := range bad {
		if _, err := ResolveLexicalPath(root, rel); err == nil {
			t.Fatalf("expected error for %q, got nil", rel)
		}
	}
}

func TestIsWithinRealRoot(t *testing.T) {
	if !isWithinRealRoot("/opt/work", "/opt/work/sub/a.yaml") {
		t.Fatalf("expected child path to be within root")
	}
	if isWithinRealRoot("/opt/work", "/opt/work2/a.yaml") {
		t.Fatalf("expected sibling prefix not to be within root")
	}
	if isWithinRealRoot("/opt/work", "/opt/etc/passwd") {
		t.Fatalf("expected parent escape not to be within root")
	}
}

func TestMatchGlob(t *testing.T) {
	cases := []struct {
		pattern string
		path    string
		want    bool
	}{
		{"*.yml", "rules/app.yml", true},
		{"**/*.yml", "rules/sub/app.yml", true},
		{"rules/**/*.conf", "rules/a/b/site.conf", true},
		{"*.json", "rules/app.yml", false},
	}

	for _, tc := range cases {
		if got := matchGlob(tc.pattern, tc.path); got != tc.want {
			t.Fatalf("matchGlob(%q, %q) = %v, want %v", tc.pattern, tc.path, got, tc.want)
		}
	}
}
