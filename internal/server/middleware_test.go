package server

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestDecodeJSONBodyLimit(t *testing.T) {
	type payload struct {
		Data string `json:"data"`
	}

	oversized := `{"data":"` + strings.Repeat("a", 256) + `"}`
	req := httptest.NewRequest(http.MethodPost, "/api/test", strings.NewReader(oversized))
	rec := httptest.NewRecorder()

	if _, ok := decodeJSON[payload](rec, req, 64); ok {
		t.Fatal("expected decodeJSON to reject oversized payload")
	}
	if rec.Code != http.StatusRequestEntityTooLarge {
		t.Fatalf("expected status 413, got %d", rec.Code)
	}
}

func TestDecodeOptionalJSONEmptyAndInvalid(t *testing.T) {
	type payload struct {
		Target string `json:"target"`
	}

	// Empty body should succeed with zero value
	reqEmpty := httptest.NewRequest(http.MethodPost, "/api/test", nil)
	recEmpty := httptest.NewRecorder()
	got, ok := decodeOptionalJSON[payload](recEmpty, reqEmpty, maxJSONBodyBytes)
	if !ok || got.Target != "" {
		t.Fatalf("expected empty body to succeed with zero struct, got ok=%v val=%+v", ok, got)
	}

	// Malformed JSON should return 400
	reqBad := httptest.NewRequest(http.MethodPost, "/api/test", strings.NewReader("{bad"))
	recBad := httptest.NewRecorder()
	if _, ok := decodeOptionalJSON[payload](recBad, reqBad, maxJSONBodyBytes); ok {
		t.Fatal("expected malformed JSON to fail")
	}
	if recBad.Code != http.StatusBadRequest {
		t.Fatalf("expected status 400, got %d", recBad.Code)
	}
}
