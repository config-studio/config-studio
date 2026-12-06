package audit

import (
	"fmt"
	"os"
	"path/filepath"
	"testing"
)

func TestLoggerRotationAndStartupTail(t *testing.T) {
	dir := t.TempDir()
	logger, err := NewLogger(dir)
	if err != nil {
		t.Fatalf("NewLogger failed: %v", err)
	}
	logger.maxFileBytes = 400
	logger.maxBackups = 2

	for i := 0; i < 20; i++ {
		if err := logger.Log(Event{
			Action:   fmt.Sprintf("test.event.%d", i),
			Severity: SeverityInfo,
			Target:   "unit-test",
		}); err != nil {
			t.Fatalf("Log %d failed: %v", i, err)
		}
	}
	_ = logger.Close()

	base := filepath.Join(dir, "audit.jsonl")
	if _, err := os.Stat(base); err != nil {
		t.Fatalf("expected active audit.jsonl: %v", err)
	}
	if _, err := os.Stat(base + ".1"); err != nil {
		t.Fatalf("expected rotated audit.jsonl.1: %v", err)
	}
	if _, err := os.Stat(base + ".2"); err != nil {
		t.Fatalf("expected rotated audit.jsonl.2: %v", err)
	}

	// Verify startup tail seek skips partial first line and loads valid tail events
	logger2, err := NewLogger(dir)
	if err != nil {
		t.Fatalf("second NewLogger failed: %v", err)
	}
	logger2.startupTailBytes = 250
	logger2.loadRecentFromDisk()
	res := logger2.Query(QueryFilter{Limit: 100})
	if res.Total == 0 {
		t.Fatalf("expected non-empty tail events after seek")
	}
	_ = logger2.Close()
}
