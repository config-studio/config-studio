package apperr

import (
	"errors"
	"fmt"
	"net/http"
)

// Code represents a canonical domain error category mapped across HTTP, WS, and Wails.
type Code string

const (
	CodeInvalidInput    Code = "INVALID_INPUT"
	CodeUnauthorized    Code = "UNAUTHORIZED"
	CodeForbidden       Code = "FORBIDDEN"
	CodeNotFound        Code = "NOT_FOUND"
	CodeConflict        Code = "CONFLICT"
	CodePayloadTooLarge Code = "PAYLOAD_TOO_LARGE"
	CodeInternal        Code = "INTERNAL"
	CodeUnavailable     Code = "UNAVAILABLE"
)

// Error is a structured domain error carrying module provenance, canonical code, and optional cause.
type Error struct {
	Module  string `json:"module"`
	Code    Code   `json:"code"`
	Message string `json:"error"`
	Cause   error  `json:"-"`
}

func (e *Error) Error() string {
	if e == nil {
		return ""
	}
	if e.Cause != nil {
		return fmt.Sprintf("[%s:%s] %s: %v", e.Module, e.Code, e.Message, e.Cause)
	}
	return fmt.Sprintf("[%s:%s] %s", e.Module, e.Code, e.Message)
}

func (e *Error) Unwrap() error {
	if e == nil {
		return nil
	}
	return e.Cause
}

// HTTPStatus maps the domain error code to an HTTP status code.
func (e *Error) HTTPStatus() int {
	if e == nil {
		return http.StatusOK
	}
	switch e.Code {
	case CodeInvalidInput:
		return http.StatusBadRequest
	case CodeUnauthorized:
		return http.StatusUnauthorized
	case CodeForbidden:
		return http.StatusForbidden
	case CodeNotFound:
		return http.StatusNotFound
	case CodeConflict:
		return http.StatusConflict
	case CodePayloadTooLarge:
		return http.StatusRequestEntityTooLarge
	case CodeUnavailable:
		return http.StatusServiceUnavailable
	default:
		return http.StatusInternalServerError
	}
}

// New creates a new structured domain error.
func New(module string, code Code, message string) *Error {
	return &Error{Module: module, Code: code, Message: message}
}

// Wrap creates a structured domain error wrapping an underlying cause.
func Wrap(module string, code Code, message string, cause error) *Error {
	return &Error{Module: module, Code: code, Message: message, Cause: cause}
}

// From extracts an *apperr.Error from an error chain if present.
func From(err error) (*Error, bool) {
	var ae *Error
	if errors.As(err, &ae) {
		return ae, true
	}
	return nil, false
}

// HTTPStatusOf returns the mapped HTTP status for err, defaulting to 500 for plain errors.
func HTTPStatusOf(err error) int {
	if err == nil {
		return http.StatusOK
	}
	if ae, ok := From(err); ok {
		return ae.HTTPStatus()
	}
	return http.StatusInternalServerError
}
