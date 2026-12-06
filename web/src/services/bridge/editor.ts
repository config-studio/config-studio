import { OpenFile, OpenFileOptions, OutlineNode } from '../../types';
import type { PluginLoader } from '../pluginLoader';

export function createEditorBridge(mgr: PluginLoader) {
  return {
    getActiveFile: () => mgr.activeFileGetter(),
    getActiveContent: () => mgr.activeFileGetter()?.content || '',
    setActiveContent: (content: string) => mgr.activeContentSetter(content),

    getMonaco: () => mgr.monacoInstance,
    getEditor: () => mgr.editorInstance,

    registerCompletionProvider: (language: string, provider: any) => {
      if (mgr.monacoInstance) {
        return mgr.monacoInstance.languages.registerCompletionItemProvider(language, provider);
      }
      mgr.queuedCompletionProviders.push({ language, provider });
      return null;
    },

    registerOutlineProvider: (provider: {
      language: string;
      parse: (content: string, filename: string) => OutlineNode[];
    }) => {
      if (provider && provider.language && provider.parse) {
        const origParse = provider.parse;
        const safeParse = (content: string, filename: string): OutlineNode[] => {
          try {
            const raw = origParse(content, filename) || [];
            const normalize = (nodes: any[]): OutlineNode[] => {
              return (nodes || []).map((n, idx) => ({
                id: n.id || `node_${idx}_${Math.random().toString(36).substring(2, 7)}`,
                label: n.label || n.name || 'node',
                type: n.type || n.kind || 'section',
                line: typeof n.line === 'number' ? n.line : 1,
                value: n.value,
                children: n.children && n.children.length > 0 ? normalize(n.children) : undefined,
              }));
            };
            return normalize(raw);
          } catch (err) {
            console.error(`[PluginLoader] Error in outline provider for ${provider.language}:`, err);
            return [];
          }
        };
        const lang = provider.language.toLowerCase();
        mgr.outlineProviders.set(lang, safeParse);
        if (lang === 'yaml') {
          mgr.outlineProviders.set('yml', safeParse);
        } else if (lang === 'yml') {
          mgr.outlineProviders.set('yaml', safeParse);
        }
        console.log(`[PluginLoader] Registered custom outline provider for ${provider.language}`);
        mgr.notify();
      }
    },

    openFile: async (path: string, options?: OpenFileOptions) => {
      await mgr.openFileHandler(path, options);
    },
    createFile: async (path: string, content?: string) => {
      await mgr.createFileHandler(path, content);
    },
    refreshFiles: async () => {
      await mgr.refreshFilesHandler();
    },
    openCustomTab: async (tab: {
      path: string;
      name: string;
      content: string;
      language?: string;
      readOnly?: boolean;
      badge?: string;
      onSave?: (content: string) => Promise<void>;
    }) => {
      await mgr.openCustomTabHandler(tab);
    },

    onFileOpen: (cb: (file: OpenFile) => void) => {
      mgr.onFileOpenCallbacks.push(cb);
    },

    onFileSave: (cb: (file: OpenFile) => void) => {
      mgr.onFileSaveCallbacks.push(cb);
    },
  };
}
