package server

import (
	"net/http"

	"config-studio/internal/apperr"
	"config-studio/internal/audit"
	appfs "config-studio/internal/fs"
	"config-studio/internal/sandbox"
)

type sandboxFS interface {
	ReadFile(path string) ([]byte, error)
	WriteFile(path string, data []byte, atomic bool) error
	ListDir(dir string) ([]appfs.FileItem, error)
}

type serverFSAdapter struct {
	fs sandboxFS
}

func (a *serverFSAdapter) ReadFile(path string) ([]byte, error) {
	return a.fs.ReadFile(path)
}

func (a *serverFSAdapter) WriteFile(path string, data []byte) error {
	return a.fs.WriteFile(path, data, true)
}

func (a *serverFSAdapter) ListFiles(dir string) ([]string, error) {
	items, err := a.fs.ListDir(dir)
	if err != nil {
		return nil, err
	}
	res := make([]string, len(items))
	for i, it := range items {
		res[i] = it.Path
	}
	return res, nil
}

// nullSandboxFS is an explicit Null Object used when Server is constructed without a filesystem service.
type nullSandboxFS struct{}

func (nullSandboxFS) ReadFile(string) ([]byte, error) {
	return nil, apperr.New("fs", apperr.CodeUnavailable, "filesystem service not initialized")
}

func (nullSandboxFS) WriteFile(string, []byte) error {
	return apperr.New("fs", apperr.CodeUnavailable, "filesystem service not initialized")
}

func (nullSandboxFS) ListFiles(string) ([]string, error) {
	return nil, apperr.New("fs", apperr.CodeUnavailable, "filesystem service not initialized")
}

// handleSandboxEval executes JavaScript code inside the ephemeral Goja sandbox.
func (s *Server) handleSandboxEval(w http.ResponseWriter, r *http.Request) {
	if s.sandbox == nil {
		jsonError(w, http.StatusInternalServerError, "sandbox service not initialized")
		return
	}

	req, ok := decodeJSON[sandbox.EvalRequest](w, r, maxJSONBodyBytes)
	if !ok {
		return
	}

	res, err := s.sandbox.Eval(r.Context(), req)
	if err != nil {
		jsonError(w, http.StatusInternalServerError, "sandbox evaluation error: "+err.Error())
		return
	}

	if s.audit != nil {
		codePreview := req.Code
		if len(codePreview) > 100 {
			codePreview = codePreview[:100] + "..."
		}
		severity := audit.SeverityInfo
		if !res.Success {
			severity = audit.SeverityWarn
		}
		_ = s.audit.Log(audit.Event{
			User:     s.getAuditUser(r),
			IP:       r.RemoteAddr,
			Action:   "sandbox.eval",
			Severity: severity,
			Target:   "goja",
			Details: map[string]any{
				"codePreview": codePreview,
				"success":     res.Success,
				"durationMs":  res.DurationMs,
				"allowWrite":  req.AllowWrite,
			},
		})
	}

	jsonResponse(w, http.StatusOK, res)
}
