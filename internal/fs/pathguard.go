package fs

import (
	"path"
	"path/filepath"
	"regexp"
	"strings"

	"config-studio/internal/apperr"
)

// ResolveLexicalPath validates and joins a relative path against rootPath without filesystem I/O.
func ResolveLexicalPath(rootPath, rel string) (string, error) {
	if strings.ContainsRune(rel, 0) {
		return "", apperr.New("fs", apperr.CodeForbidden, "access denied: null byte in path")
	}
	if filepath.VolumeName(rel) != "" || strings.Contains(rel, ":") {
		return "", apperr.New("fs", apperr.CodeForbidden, "access denied: absolute paths or drive letters are not allowed")
	}

	cleanRoot := filepath.Clean(rootPath)
	clean := filepath.Clean(filepath.Join(cleanRoot, rel))

	if clean != cleanRoot && !strings.HasPrefix(clean, cleanRoot+string(filepath.Separator)) {
		return "", apperr.New("fs", apperr.CodeForbidden, "access denied: path is outside working directory")
	}
	return clean, nil
}

// isWithinRealRoot verifies via lexical relative path check that realPath is contained inside realRoot.
func isWithinRealRoot(realRoot, realPath string) bool {
	relToRoot, err := filepath.Rel(realRoot, realPath)
	if err != nil {
		return false
	}
	return relToRoot != ".." && !strings.HasPrefix(relToRoot, ".."+string(filepath.Separator))
}

// matchGlob matches a path against single or double-star glob patterns.
func matchGlob(pattern, relPath string) bool {
	pattern = strings.ReplaceAll(pattern, "\\", "/")
	relPath = strings.ReplaceAll(relPath, "\\", "/")
	pattern = strings.TrimPrefix(pattern, "./")
	relPath = strings.TrimPrefix(relPath, "./")

	if pattern == "*" || pattern == "**" || pattern == "**/*" {
		return true
	}

	if !strings.Contains(pattern, "**") {
		if !strings.Contains(pattern, "/") {
			if matched, _ := path.Match(pattern, path.Base(relPath)); matched {
				return true
			}
		}
		if matched, _ := path.Match(pattern, relPath); matched {
			return true
		}
		return false
	}

	var sb strings.Builder
	sb.WriteString("(?i)^")
	i := 0
	n := len(pattern)
	for i < n {
		if i+4 <= n && pattern[i:i+4] == "/**/" {
			sb.WriteString("(?:/.+/|/)")
			i += 4
		} else if i+3 <= n && pattern[i:i+3] == "/**" {
			sb.WriteString("(?:/.*)?")
			i += 3
		} else if i+3 <= n && pattern[i:i+3] == "**/" {
			sb.WriteString("(?:^|.*/)")
			i += 3
		} else if i+2 <= n && pattern[i:i+2] == "**" {
			sb.WriteString(".*")
			i += 2
		} else if pattern[i] == '*' {
			sb.WriteString("[^/]*")
			i++
		} else if pattern[i] == '?' {
			sb.WriteString("[^/]")
			i++
		} else {
			sb.WriteString(regexp.QuoteMeta(string(pattern[i])))
			i++
		}
	}
	sb.WriteString("$")

	re, err := regexp.Compile(sb.String())
	if err != nil {
		return false
	}
	return re.MatchString(relPath)
}
