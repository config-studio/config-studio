import {
  ToolbarButtonDef,
  SplitPanelDef,
  HeaderItemDef,
  ContextMenuItem,
  ContextMenuTarget,
} from '../../types';
import { contextMenuRegistry } from '../contextMenuRegistry';
import type { PluginLoader, BottomPanelDef } from '../pluginLoader';

export interface SplitWebviewDef {
  id: string;
  pluginId: string;
  title: string;
  url: string;
  icon?: string;
  port?: number;
  refreshOnSave?: boolean;
  open?: boolean;
}

export function createPanelsBridge(mgr: PluginLoader) {
  const toggleSplitPanel = (panelDef: Partial<SplitPanelDef> & { id: string }) => {
    let existing = mgr.splitPanels.find((p) => p.id === panelDef.id);
    if (!existing && panelDef.render) {
      existing = {
        id: panelDef.id,
        pluginId: panelDef.pluginId || 'unknown',
        title: panelDef.title || 'Panel',
        icon: panelDef.icon,
        port: panelDef.port,
        url: panelDef.url,
        refreshOnSave: panelDef.refreshOnSave,
        onReload: panelDef.onReload,
        open: panelDef.open !== undefined ? panelDef.open : true,
        render: panelDef.render,
      };
      mgr.splitPanels.push(existing);
    } else if (existing) {
      if (panelDef.open !== undefined) {
        existing.open = panelDef.open;
      } else {
        existing.open = !existing.open;
      }
      if (panelDef.title) existing.title = panelDef.title;
      if (panelDef.icon) existing.icon = panelDef.icon;
      if (panelDef.port !== undefined) existing.port = panelDef.port;
      if (panelDef.url) existing.url = panelDef.url;
      if (panelDef.refreshOnSave !== undefined) existing.refreshOnSave = panelDef.refreshOnSave;
      if (panelDef.onReload) existing.onReload = panelDef.onReload;
      if (panelDef.render) existing.render = panelDef.render;
    }

    if (existing && existing.open) {
      mgr.activeSplitPanelId = existing.id;
    } else if (mgr.activeSplitPanelId === panelDef.id) {
      const remaining = mgr.splitPanels.find((p) => p.id !== panelDef.id && p.open);
      mgr.activeSplitPanelId = remaining ? remaining.id : null;
    }
    mgr.notify();
  };

  const registerSplitWebview = (def: SplitWebviewDef) => {
    let iframeEl: HTMLIFrameElement | null = null;
    const currentUrl = def.url;

    const renderWebview = (container: HTMLElement) => {
      container.innerHTML = '';
      const wrapper = document.createElement('div');
      wrapper.className = 'w-full h-full flex flex-col bg-base overflow-hidden relative';

      iframeEl = document.createElement('iframe');
      iframeEl.src = currentUrl;
      iframeEl.className = 'w-full h-full border-none flex-1';
      iframeEl.setAttribute('allow', 'cross-origin-isolated; autoplay; clipboard-write; encrypted-media; fullscreen');

      wrapper.appendChild(iframeEl);
      container.appendChild(wrapper);
    };

    const panelDef: SplitPanelDef = {
      id: def.id,
      pluginId: def.pluginId,
      title: def.title,
      icon: def.icon,
      port: def.port,
      url: def.url,
      refreshOnSave: def.refreshOnSave !== false,
      open: def.open ?? true,
      render: renderWebview,
      onReload: () => {
        if (iframeEl) {
          iframeEl.src = iframeEl.src;
        }
      },
    };

    mgr.splitPanels = mgr.splitPanels.filter((p) => p.id !== panelDef.id);
    mgr.splitPanels.push(panelDef);
    if (panelDef.open) {
      mgr.activeSplitPanelId = panelDef.id;
    }
    mgr.notify();
  };

  return {
    registerToolbarButton: (btn: ToolbarButtonDef) => {
      if ((!btn.fileMatches || btn.fileMatches.length === 0) && btn.pluginId) {
        const plugin = mgr.plugins.find((p) => p.id === btn.pluginId);
        if (plugin?.fileMatches && plugin.fileMatches.length > 0) {
          btn.fileMatches = [...plugin.fileMatches];
        }
      }
      mgr.toolbarButtons = mgr.toolbarButtons.filter((b) => b.id !== btn.id);
      mgr.toolbarButtons.push(btn);
      mgr.notify();
    },

    registerSplitPanel: (panel: SplitPanelDef) => {
      mgr.splitPanels = mgr.splitPanels.filter((p) => p.id !== panel.id);
      mgr.splitPanels.push(panel);
      mgr.notify();
    },

    toggleSplitPanel,
    registerSplitWebview,

    toggleSplitWebview: (id: string, updates?: Partial<SplitWebviewDef>) => {
      const existing = mgr.splitPanels.find((p) => p.id === id);
      if (existing) {
        toggleSplitPanel({ id, ...updates });
      } else if (updates && updates.url && updates.title) {
        registerSplitWebview({
          id,
          pluginId: updates.pluginId || 'unknown',
          title: updates.title,
          url: updates.url,
          ...updates,
        });
      }
    },

    closeSplitWebview: (id?: string) => {
      const targetId = id || mgr.activeSplitPanelId;
      if (targetId) {
        mgr.closeSplitPanel(targetId);
      }
    },

    reloadSplitWebview: (id?: string) => {
      const targetId = id || mgr.activeSplitPanelId;
      if (targetId) {
        const panel = mgr.splitPanels.find((p) => p.id === targetId);
        if (panel && typeof panel.onReload === 'function') {
          panel.onReload();
        }
      }
    },

    setActiveSplitPanel: (panelId: string) => {
      mgr.setActiveSplitPanel(panelId);
    },

    registerBottomPanel: (panel: BottomPanelDef) => {
      mgr.bottomPanels = mgr.bottomPanels.filter((p) => p.id !== panel.id);
      mgr.bottomPanels.push(panel);
      mgr.notify();
    },

    toggleBottomPanel: (panelDef: Partial<BottomPanelDef> & { id: string }) => {
      let existing = mgr.bottomPanels.find((p) => p.id === panelDef.id);
      if (!existing && panelDef.render) {
        existing = {
          id: panelDef.id,
          pluginId: panelDef.pluginId || 'unknown',
          title: panelDef.title || 'Bottom Panel',
          open: true,
          render: panelDef.render,
        };
        mgr.bottomPanels.push(existing);
      } else if (existing) {
        if (panelDef.open !== undefined) {
          existing.open = panelDef.open;
        } else {
          existing.open = !existing.open;
        }
        if (panelDef.render) existing.render = panelDef.render;
      }

      mgr.activeBottomPanelId = existing && existing.open ? existing.id : null;
      mgr.notify();
    },

    registerHeaderItem: (item: HeaderItemDef) => {
      mgr.headerItems = mgr.headerItems.filter((h) => h.id !== item.id);
      mgr.headerItems.push(item);
      mgr.notify();
    },

    registerContextMenu: (item: ContextMenuItem) => contextMenuRegistry.register(item),

    contextMenu: {
      register: (item: ContextMenuItem) => contextMenuRegistry.register(item),
      unregister: (id: string) => contextMenuRegistry.unregister(id),
      getItemsForTarget: (target: ContextMenuTarget) => contextMenuRegistry.getItemsForTarget(target),
    },
  };
}
