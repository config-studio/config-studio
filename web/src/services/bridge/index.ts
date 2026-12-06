import type { PluginLoader } from '../pluginLoader';
import { createPanelsBridge } from './panels';
import { createEditorBridge } from './editor';
import { createFsBridge } from './fs';
import { createTargetsBridge } from './targets';
import { createServicesBridge } from './services';
import { createUIBridge } from './ui';

export { createScopedBridge } from './scoped';

export function buildBaseBridge(mgr: PluginLoader) {
  const panels = createPanelsBridge(mgr);
  const editor = createEditorBridge(mgr);
  const fsBridge = createFsBridge();
  const services = createServicesBridge(mgr);
  const targets = createTargetsBridge(mgr, services.services.getOptional);
  const ui = createUIBridge(mgr);

  const bridge = {
    ...panels,
    ...editor,
    ...fsBridge,
    ...targets,
    ...services,
    ...ui,
    onUnload: (_callback: () => void) => () => {},
  };

  try {
    Object.freeze(bridge.fs);
    Object.freeze(bridge.ssh);
    Object.freeze(bridge.services);
    Object.freeze(bridge.contextMenu);
    Object.freeze(bridge.secrets);
    Object.freeze(bridge.ui);
    Object.freeze(bridge.sysinfo);
    Object.freeze(bridge.telemetry);
    Object.freeze(bridge.logs);
    Object.freeze(bridge.targets);
  } catch (err) {
    console.warn('[PluginBridge] Could not freeze some bridge namespaces:', err);
  }

  return bridge;
}

export type ConfigStudioBridge = ReturnType<typeof buildBaseBridge>;

export function setupGlobalAPI(mgr: PluginLoader): ConfigStudioBridge {
  const bridge = buildBaseBridge(mgr);
  (window as any).ConfigStudio = bridge;
  return bridge;
}
