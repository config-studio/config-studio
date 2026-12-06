package apperr

import (
	"errors"
	"net/http"
	"testing"
)

func TestErrorFormattingAndUnwrap(t *testing.T) {
	root := errors.New("io timeout")
	err := Wrap("fleet", CodeUnavailable, "agent unreachable", root)

	if !errors.Is(err, root) {
		t.Fatalf("expected errors.Is to match wrapped cause")
	}
	if err.Error() != "[fleet:UNAVAILABLE] agent unreachable: io timeout" {
		t.Fatalf("unexpected Error() string: %q", err.Error())
	}
	if err.HTTPStatus() != http.StatusServiceUnavailable {
		t.Fatalf("expected 503, got %d", err.HTTPStatus())
	}

	ae, ok := From(err)
	if !ok || ae.Module != "fleet" || ae.Code != CodeUnavailable {
		t.Fatalf("unexpected From() result: %+v, ok=%v", ae, ok)
	}
}

func TestHTTPStatusMapping(t *testing.T) {
	cases := []struct {
		code   Code
		status int
	}{
		{CodeInvalidInput, http.StatusBadRequest},
		{CodeUnauthorized, http.StatusUnauthorized},
		{CodeForbidden, http.StatusForbidden},
		{CodeNotFound, http.StatusNotFound},
		{CodeConflict, http.StatusConflict},
		{CodePayloadTooLarge, http.StatusRequestEntityTooLarge},
		{CodeUnavailable, http.StatusServiceUnavailable},
		{CodeInternal, http.StatusInternalServerError},
	}

	for _, tc := range cases {
		err := New("test", tc.code, "msg")
		if got := HTTPStatusOf(err); got != tc.status {
			t.Fatalf("code %s: expected %d, got %d", tc.code, tc.status, got)
		}
	}

	if got := HTTPStatusOf(errors.New("plain")); got != http.StatusInternalServerError {
		t.Fatalf("plain error: expected 500, got %d", got)
	}
}
