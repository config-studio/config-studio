import { Settings } from '../types';
import { getLuminance } from '../utils/color';

/**
 * Registers Config Studio dark and light Monaco themes derived from user settings.
 */
export function defineCustomMonacoThemes(monaco: any, settings: Settings): void {
  monaco.editor.defineTheme('custom-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'type', foreground: '00d2b4' },
      { token: 'string', foreground: '4ade80' },
      { token: 'number', foreground: 'facc15' },
      { token: 'keyword', foreground: '38bdf8' },
      { token: 'comment', foreground: '6b7280', fontStyle: 'italic' },
    ],
    colors: {
      'editor.background': settings.baseColor || '#161b22',
      'editorLineNumber.foreground': '#4b5563',
      'editorLineNumber.activeForeground': settings.accentColor || '#00d2b4',
      'editor.selectionBackground': '#264f78',
      'editor.lineHighlightBackground': '#1f242c',
      'editorCursor.foreground': settings.accentColor || '#00d2b4',
    },
  });

  const lightBg =
    getLuminance(settings.baseColor || '') > 0.55
      ? settings.baseColor
      : '#ffffff';

  monaco.editor.defineTheme('custom-light', {
    base: 'vs',
    inherit: true,
    rules: [
      { token: 'type', foreground: '0284c7' },
      { token: 'string', foreground: '15803d' },
      { token: 'number', foreground: 'b45309' },
      { token: 'keyword', foreground: '0369a1' },
      { token: 'comment', foreground: '9ca3af', fontStyle: 'italic' },
    ],
    colors: {
      'editor.background': lightBg,
      'editorLineNumber.foreground': '#9ca3af',
      'editorLineNumber.activeForeground': settings.accentColor || '#00d2b4',
      'editor.selectionBackground': '#bfdbfe',
      'editorCursor.foreground': settings.accentColor || '#00d2b4',
    },
  });
}
