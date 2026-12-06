package fs

import (
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
)

// SearchFilesRoot searches files matching query inside a specific root or across all roots.
func (s *Service) SearchFilesRoot(rootID, query string) ([]FileItem, error) {
	wm := s.ensureWorkspaces()
	var searchRoots []WorkspaceRoot

	if rootID != "" {
		root, ok := wm.Get(rootID)
		if !ok {
			return nil, fmt.Errorf("workspace root '%s' not found", rootID)
		}
		searchRoots = []WorkspaceRoot{root}
	} else {
		searchRoots = wm.List()
	}

	items := make([]FileItem, 0)
	q := strings.ToLower(strings.TrimSpace(query))

	for _, root := range searchRoots {
		if len(items) >= 200 {
			break
		}

		_ = filepath.Walk(root.Path, func(path string, info os.FileInfo, err error) error {
			if err != nil || path == root.Path {
				return nil
			}
			if info.IsDir() && strings.HasPrefix(info.Name(), ".") {
				return filepath.SkipDir
			}

			rel, err := filepath.Rel(root.Path, path)
			if err != nil {
				return nil
			}
			rel = filepath.ToSlash(rel)

			nameLower := strings.ToLower(info.Name())
			relLower := strings.ToLower(rel)

			if q == "" || strings.Contains(nameLower, q) || strings.Contains(relLower, q) {
				modTime, createTime := GetFileTimes(info)
				items = append(items, FileItem{
					Name:        info.Name(),
					Path:        rel,
					Root:        root.ID,
					FullRelPath: root.ID + ":" + rel,
					IsDir:       info.IsDir(),
					Size:        info.Size(),
					ModTime:     modTime,
					CreatedAt:   createTime,
					Extension:   strings.ToLower(filepath.Ext(info.Name())),
				})
			}

			if len(items) >= 200 {
				return filepath.SkipDir
			}
			return nil
		})
	}

	if q != "" {
		sort.Slice(items, func(i, j int) bool {
			if items[i].IsDir != items[j].IsDir {
				return !items[i].IsDir
			}
			iName := strings.ToLower(items[i].Name)
			jName := strings.ToLower(items[j].Name)

			iExact := iName == q
			jExact := jName == q
			if iExact != jExact {
				return iExact
			}

			iPrefix := strings.HasPrefix(iName, q)
			jPrefix := strings.HasPrefix(jName, q)
			if iPrefix != jPrefix {
				return iPrefix
			}

			iContainsName := strings.Contains(iName, q)
			jContainsName := strings.Contains(jName, q)
			if iContainsName != jContainsName {
				return iContainsName
			}

			return iName < jName
		})
	} else {
		sort.Slice(items, func(i, j int) bool {
			if items[i].IsDir != items[j].IsDir {
				return !items[i].IsDir
			}
			return strings.ToLower(items[i].Name) < strings.ToLower(items[j].Name)
		})
	}

	if len(items) > 50 {
		items = items[:50]
	}

	return items, nil
}

// SearchFiles searches across all roots.
func (s *Service) SearchFiles(query string) ([]FileItem, error) {
	return s.SearchFilesRoot("", query)
}
