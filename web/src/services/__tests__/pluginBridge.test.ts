import { describe, it, expect, vi } from 'vitest';
import { PluginLoader } from '../pluginLoader';
import { setupGlobalAPI, createScopedBridge } from '../bridge';

describe('PluginBridge Scoped Hot-Unload', () => {
  it('invokes onUnload, removes file hooks, outlineProviders, and disposes Monaco completion providers', () => {
    const mgr = new PluginLoader();
    const disposeMock = vi.fn();
    mgr.monacoInstance = {
      languages: {
        registerCompletionItemProvider: vi.fn(() => ({ dispose: disposeMock })),
      },
    };

    const baseBridge = setupGlobalAPI(mgr);
    const scoped = createScopedBridge(mgr, baseBridge, 'test-plugin');

    const unloadCb = vi.fn();
    const openCb = vi.fn();
    const saveCb = vi.fn();

    scoped.onUnload(unloadCb);
    scoped.onFileOpen(openCb);
    scoped.onFileSave(saveCb);
    scoped.registerCompletionProvider('yaml', { provideCompletionItems: () => ({ suggestions: [] }) });
    scoped.registerOutlineProvider({
      language: 'yaml',
      parse: () => [{ id: '1', label: 'root', type: 'section', line: 1 }],
    });

    expect(mgr.onFileOpenCallbacks).toContain(openCb);
    expect(mgr.onFileSaveCallbacks).toContain(saveCb);
    expect(mgr.outlineProviders.has('yaml')).toBe(true);
    expect(mgr.outlineProviders.has('yml')).toBe(true);

    mgr.removePluginAssets('test-plugin');

    expect(unloadCb).toHaveBeenCalledTimes(1);
    expect(mgr.onFileOpenCallbacks).not.toContain(openCb);
    expect(mgr.onFileSaveCallbacks).not.toContain(saveCb);
    expect(mgr.outlineProviders.has('yaml')).toBe(false);
    expect(mgr.outlineProviders.has('yml')).toBe(false);
    expect(disposeMock).toHaveBeenCalledTimes(1);
  });
});
