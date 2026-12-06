import { api } from '../api';
import { sysinfoService, formatBytes, formatUptime } from '../sysinfo';
import { telemetry } from '../telemetry';
import { logStreamService, OpenLogStreamOptions } from '../logStream';
import {
  registerPluginLocales,
  getPluginT,
  registerLanguagePack,
  LanguagePack,
} from '../../utils/i18n';
import { SecretItem } from '../../types';
import type { PluginLoader } from '../pluginLoader';

export function createServicesBridge(mgr: PluginLoader) {
  const getService = async (serviceName: string, consumerPluginId: string) => {
    if (!serviceName || !consumerPluginId) {
      throw new Error('[Services] get requires serviceName and consumerPluginId');
    }

    const reg = mgr.registeredServices.get(serviceName);
    if (!reg) {
      throw new Error(`[Services] Service '${serviceName}' is not registered or provider is inactive`);
    }

    const consumer = mgr.plugins.find((p) => p.id === consumerPluginId);
    if (!consumer) {
      throw new Error(`[Services] Consumer plugin '${consumerPluginId}' not found`);
    }

    const hasHardDep =
      consumer.dependencies &&
      Object.prototype.hasOwnProperty.call(consumer.dependencies, reg.providerPluginId);
    const hasOptDep =
      consumer.optionalDependencies &&
      Object.prototype.hasOwnProperty.call(consumer.optionalDependencies, reg.providerPluginId);
    if (!hasHardDep && !hasOptDep) {
      throw new Error(
        `[Services] Security violation: Plugin '${consumerPluginId}' cannot access service '${serviceName}'. Missing dependency '${reg.providerPluginId}' in manifest.dependencies or manifest.optionalDependencies`
      );
    }

    const hasPerm = consumer.permissions?.some(
      (p) =>
        p === `service:${serviceName}` ||
        p === `service.${serviceName}` ||
        p === 'service:*'
    );
    if (!hasPerm) {
      throw new Error(
        `[Services] Security violation: Plugin '${consumerPluginId}' lacks permission 'service:${serviceName}' in manifest.permissions`
      );
    }

    const target = reg.implementation;
    return new Proxy(target, {
      get(obj, prop, receiver) {
        const orig = Reflect.get(obj, prop, receiver);
        if (typeof orig === 'function') {
          return async (...args: any[]) => {
            try {
              return await orig.apply(obj, args);
            } catch (err: any) {
              console.error(
                `[Services] Error calling ${serviceName}.${String(prop)} from ${consumerPluginId}:`,
                err
              );
              throw err;
            }
          };
        }
        return orig;
      },
    });
  };

  const getOptionalService = async (serviceName: string, consumerPluginId: string) => {
    if (!serviceName || !consumerPluginId) return null;
    if (!mgr.registeredServices.has(serviceName)) return null;
    try {
      return await getService(serviceName, consumerPluginId);
    } catch {
      return null;
    }
  };

  return {
    getLanguage: () => mgr.currentLanguage,
    i18n: {
      getLanguage: () => mgr.currentLanguage,
      onLanguageChange: (cb: (lang: string) => void) => {
        mgr.languageChangeCallbacks.add(cb);
        try {
          cb(mgr.currentLanguage);
        } catch (e) {
          console.error(e);
        }
        return () => mgr.languageChangeCallbacks.delete(cb);
      },
      registerLocales: (pluginId: string, locales: Record<string, Record<string, string>>) => {
        registerPluginLocales(pluginId, locales);
      },
      registerLanguagePack: (pack: LanguagePack) => {
        registerLanguagePack(pack);
      },
      t: (pluginId: string, key: string, fallback?: string, params?: Record<string, any>) => {
        return getPluginT(pluginId, mgr.currentLanguage)(key, fallback, params);
      },
      scoped: (pluginId: string) => {
        const fn = (key: string, fallback?: string, params?: Record<string, any>) =>
          getPluginT(pluginId, mgr.currentLanguage)(key, fallback, params);

        return Object.assign(fn, {
          t: fn,
          getLanguage: () => mgr.currentLanguage,
          onLanguageChange: (cb: (lang: string) => void) => {
            mgr.languageChangeCallbacks.add(cb);
            try {
              cb(mgr.currentLanguage);
            } catch (e) {
              console.error(e);
            }
            return () => mgr.languageChangeCallbacks.delete(cb);
          },
        });
      },
    },

    services: {
      register: (serviceName: string, implementation: any, providerPluginId: string) => {
        if (!serviceName || !implementation || !providerPluginId) {
          throw new Error('[Services] register requires serviceName, implementation, and providerPluginId');
        }
        const provider = mgr.plugins.find((p) => p.id === providerPluginId);
        if (!provider) {
          console.warn(`[Services] Provider plugin '${providerPluginId}' not found in active plugins list`);
        } else if (!provider.providesServices?.includes(serviceName)) {
          console.warn(`[Services] Plugin '${providerPluginId}' did not declare providesServices: ['${serviceName}'] in its manifest`);
        }
        mgr.registeredServices.set(serviceName, {
          serviceName,
          providerPluginId,
          implementation,
        });
        console.log(`[Services] Registered inter-plugin service '${serviceName}' from provider '${providerPluginId}'`);
      },
      get: getService,
      has: (serviceName: string) => mgr.registeredServices.has(serviceName),
      getOptional: getOptionalService,
      list: () => Array.from(mgr.registeredServices.keys()),
    },

    secrets: {
      get: async (id: string) => api.getSecretValue(id),
      set: async (item: SecretItem) => api.saveSecret(item),
      delete: async (id: string) => api.deleteSecret(id),
      listShared: async () => api.listSharedSecrets(),
      list: async () => api.listSecrets(),
      getStatus: async () => api.getSecretsStatus(),
      unlock: async (password: string) => {
        const res = await api.unlockSecrets(password);
        return res.success;
      },
    },

    registerPluginSettings: (pluginId: string, def: { render: (container: HTMLElement) => void }) => {
      if (pluginId && def?.render) {
        mgr.pluginSettingsPanels.set(pluginId, def.render);
      }
    },
    getPluginSettings: (pluginId: string) => api.getPluginSettings(pluginId),
    savePluginSettings: (pluginId: string, settings: Record<string, any>) => api.savePluginSettings(pluginId, settings),

    sysinfo: {
      get: () => sysinfoService.getState().metrics,
      getState: () => sysinfoService.getState(),
      refresh: () => sysinfoService.refresh(),
      setActiveNode: (id: string, name: string) => sysinfoService.setActiveNode(id, name),
      subscribe: (cb: (state: any) => void) => sysinfoService.subscribe(cb),
      formatBytes,
      formatUptime,
    },

    telemetry: {
      captureError: (err: Error, context?: Record<string, any>) => telemetry.captureError(err, context),
      log: (action: string, details?: Record<string, any>, severity?: 'info' | 'warn' | 'critical') =>
        telemetry.record({ action, details, severity: severity as any, source: 'plugin' }),
    },

    logs: {
      openStream: (opts: OpenLogStreamOptions) => {
        const id = logStreamService.openStream(opts);
        window.dispatchEvent(new CustomEvent('cs:open-log-stream', { detail: opts }));
        return id;
      },
      closeStream: (id: string) => logStreamService.closeStream(id),
      getSessions: () => logStreamService.getSessions(),
      clear: (id: string) => logStreamService.clear(id),
      reconnect: (id: string) => logStreamService.reconnect(id),
      subscribe: (cb: (sessions: any[], activeId: string) => void) => logStreamService.subscribe(cb),
    },

    showNotification: (msg: string, type?: 'info' | 'success' | 'error' | 'warning', title?: string) => {
      mgr.notificationHandler(msg, type as any, title);
    },

    showToast: (msg: string, type?: 'info' | 'success' | 'error' | 'warning', title?: string) => {
      mgr.notificationHandler(msg, type as any, title);
    },
  };
}
