package plugin

import (
	"encoding/json"
	"io"
	"os"
	"path/filepath"
	"strings"

	"config-studio/internal/cspkg"
)

// enrichManifestLocales populates and merges locales and language packs from the plugin directory.
func enrichManifestLocales(manifest *Manifest, pluginDir string) {
	if len(manifest.Permissions) == 0 && len(manifest.Capabilities) > 0 {
		manifest.Permissions = manifest.Capabilities
	}
	if manifest.CSS == "" && len(manifest.Styles) > 0 {
		manifest.CSS = manifest.Styles[0]
	}
	if manifest.Locales == nil {
		manifest.Locales = make(map[string]map[string]string)
	}

	localesDir := filepath.Join(pluginDir, "locales")
	if stat, err := os.Stat(localesDir); err == nil && stat.IsDir() {
		files, _ := os.ReadDir(localesDir)
		for _, f := range files {
			if !f.IsDir() && strings.HasSuffix(strings.ToLower(f.Name()), ".json") {
				langCode := strings.TrimSuffix(strings.ToLower(f.Name()), ".json")
				content, err := os.ReadFile(filepath.Join(localesDir, f.Name()))
				if err == nil {
					mergeLocaleJSON(manifest, langCode, content)
				}
			}
		}
	}

	for _, fname := range []string{"local.json", "localization.json", "locale.json"} {
		locPackFile := filepath.Join(pluginDir, fname)
		if content, err := os.ReadFile(locPackFile); err == nil {
			applyLocalizationData(manifest, content)
			break
		}
	}

	if len(manifest.Locales) == 0 {
		manifest.Locales = nil
	}
}

func mergeLocaleJSON(manifest *Manifest, langCode string, content []byte) {
	var dict map[string]string
	if err := json.Unmarshal(content, &dict); err != nil || len(dict) == 0 {
		return
	}
	if manifest.Locales[langCode] == nil {
		manifest.Locales[langCode] = dict
		return
	}
	for k, v := range dict {
		manifest.Locales[langCode][k] = v
	}
}

// applyLocalizationData populates or merges language pack definition and translations into manifest.
func applyLocalizationData(manifest *Manifest, data []byte) {
	var pack LanguagePackDef
	if err := json.Unmarshal(data, &pack); err == nil && (pack.Code != "" || len(pack.Translations) > 0) {
		if manifest.Localization == nil {
			manifest.Localization = &pack
			return
		}
		if manifest.Localization.Code == "" {
			manifest.Localization.Code = pack.Code
		}
		if manifest.Localization.Name == "" {
			manifest.Localization.Name = pack.Name
		}
		if manifest.Localization.Flag == "" {
			manifest.Localization.Flag = pack.Flag
		}
		if manifest.Localization.Translations == nil {
			manifest.Localization.Translations = pack.Translations
		} else {
			for k, v := range pack.Translations {
				manifest.Localization.Translations[k] = v
			}
		}
		return
	}

	var dict map[string]string
	if err := json.Unmarshal(data, &dict); err == nil && len(dict) > 0 {
		if manifest.Localization == nil {
			code := strings.TrimPrefix(manifest.ID, "lang-")
			manifest.Localization = &LanguagePackDef{
				Code:         code,
				Name:         manifest.Name,
				Translations: dict,
			}
		} else if manifest.Localization.Translations == nil {
			manifest.Localization.Translations = dict
		} else {
			for k, v := range dict {
				manifest.Localization.Translations[k] = v
			}
		}
	}
}

func enrichManifestLocalesFromCSPKG(manifest *Manifest, pkgPath string) {
	if len(manifest.Permissions) == 0 && len(manifest.Capabilities) > 0 {
		manifest.Permissions = manifest.Capabilities
	}
	if manifest.CSS == "" && len(manifest.Styles) > 0 {
		manifest.CSS = manifest.Styles[0]
	}
	zr, err := cspkg.OpenZipReader(pkgPath)
	if err != nil {
		return
	}

	if manifest.Locales == nil {
		manifest.Locales = make(map[string]map[string]string)
	}

	for _, f := range zr.File {
		clean := filepath.ToSlash(filepath.Clean(f.Name))
		if strings.HasPrefix(clean, "locales/") && strings.HasSuffix(strings.ToLower(clean), ".json") {
			rc, err := f.Open()
			if err == nil {
				data, err := io.ReadAll(rc)
				rc.Close()
				if err == nil {
					langCode := strings.TrimSuffix(filepath.Base(clean), ".json")
					mergeLocaleJSON(manifest, langCode, data)
				}
			}
		} else if clean == "local.json" || clean == "localization.json" || clean == "locale.json" {
			rc, err := f.Open()
			if err == nil {
				data, err := io.ReadAll(rc)
				rc.Close()
				if err == nil {
					applyLocalizationData(manifest, data)
				}
			}
		}
	}

	if len(manifest.Locales) == 0 {
		manifest.Locales = nil
	}
}
