import {
  OpenFile,
  OutlineNode,
  ToolbarButtonDef,
  SplitPanelDef,
  HeaderItemDef,
  ContextMenuItem,
} from '../../types';
import type { PluginLoader, BottomPanelDef } from '../pluginLoader';
import type { ConfigStudioBridge } from './index';

export function createScopedBridge(
  mgr: PluginLoader,
  baseBridge: ConfigStudioBridge,
  pluginId: string
): ConfigStudioBridge {
  const scoped: ConfigStudioBridge = Object.create(baseBridge);

  scoped.onUnload = (cb: () => void) => {
    let active = true;
    const wrapped = () => {
      if (!active) return;
      active = false;
      cb();
    };
    mgr.registerDisposable(pluginId, wrapped);
    return () => {
      active = false;
    };
  };

  scoped.onFileOpen = (cb: (file: OpenFile) => void) => {
    baseBridge.onFileOpen(cb);
    mgr.registerDisposable(pluginId, () => {
      mgr.onFileOpenCallbacks = mgr.onFileOpenCallbacks.filter((fn) => fn !== cb);
    });
  };

  scoped.onFileSave = (cb: (file: OpenFile) => void) => {
    baseBridge.onFileSave(cb);
    mgr.registerDisposable(pluginId, () => {
      mgr.onFileSaveCallbacks = mgr.onFileSaveCallbacks.filter((fn) => fn !== cb);
    });
  };

  scoped.registerCompletionProvider = (language: string, provider: any) => {
    const disposable = baseBridge.registerCompletionProvider(language, provider);
    if (disposable && typeof disposable.dispose === 'function') {
      mgr.registerDisposable(pluginId, () => disposable.dispose());
    } else {
      mgr.registerDisposable(pluginId, () => {
        mgr.queuedCompletionProviders = mgr.queuedCompletionProviders.filter(
          (q) => !(q.language === language && q.provider === provider)
        );
      });
    }
    return disposable;
  };

  scoped.registerOutlineProvider = (provider: {
    language: string;
    parse: (content: string, filename: string) => OutlineNode[];
  }) => {
    baseBridge.registerOutlineProvider(provider);
    if (provider?.language) {
      const lang = provider.language.toLowerCase();
      const registeredFn = mgr.outlineProviders.get(lang);
      if (registeredFn) {
        mgr.registerDisposable(pluginId, () => {
          if (mgr.outlineProviders.get(lang) === registeredFn) {
            mgr.outlineProviders.delete(lang);
          }
          if (lang === 'yaml' && mgr.outlineProviders.get('yml') === registeredFn) {
            mgr.outlineProviders.delete('yml');
          } else if (lang === 'yml' && mgr.outlineProviders.get('yaml') === registeredFn) {
            mgr.outlineProviders.delete('yaml');
          }
          mgr.notify();
        });
      }
    }
  };

  scoped.registerToolbarButton = (btn: ToolbarButtonDef) => {
    baseBridge.registerToolbarButton({ ...btn, pluginId: btn.pluginId || pluginId });
  };

  scoped.registerSplitPanel = (panel: SplitPanelDef) => {
    baseBridge.registerSplitPanel({ ...panel, pluginId: panel.pluginId || pluginId });
  };

  scoped.registerBottomPanel = (panel: BottomPanelDef) => {
    baseBridge.registerBottomPanel({ ...panel, pluginId: panel.pluginId || pluginId });
  };

  scoped.registerHeaderItem = (item: HeaderItemDef) => {
    baseBridge.registerHeaderItem({ ...item, pluginId: item.pluginId || pluginId });
  };

  scoped.registerContextMenu = (item: ContextMenuItem) => {
    return baseBridge.registerContextMenu({ ...item, pluginId: item.pluginId || pluginId });
  };

  scoped.logs = Object.freeze({
    ...baseBridge.logs,
    subscribe: (cb: (sessions: any[], activeId: string) => void) => {
      const unsub = baseBridge.logs.subscribe(cb);
      mgr.registerDisposable(pluginId, unsub);
      return unsub;
    },
  });

  scoped.sysinfo = Object.freeze({
    ...baseBridge.sysinfo,
    subscribe: (cb: (state: any) => void) => {
      const unsub = baseBridge.sysinfo.subscribe(cb);
      mgr.registerDisposable(pluginId, unsub);
      return unsub;
    },
  });

  return scoped;
}
