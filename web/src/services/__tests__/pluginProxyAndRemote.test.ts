import { describe, it, expect, vi, beforeEach } from 'vitest';
import { setRemoteEndpoint, getRemoteEndpoint } from '../api/client';

describe('Plugin scopedWindow Proxy & Remote Endpoint TOTP rotation', () => {
  beforeEach(() => {
    setRemoteEndpoint(null, '');
  });

  it('forwards WebIDL getters with target as this and keeps constructors working', () => {
    const fakeTarget: Record<string | symbol, any> = {
      CustomEvent,
      cryptoObj: { subtle: true },
      get crypto() {
        if (this !== fakeTarget) {
          throw new TypeError("'get crypto' called on an object that does not implement interface Window.");
        }
        return this.cryptoObj;
      },
      greet(prefix: string) {
        return `${prefix}:${this === fakeTarget}`;
      },
    };
    const scopedBridge = { version: '2.3.24' };

    const scopedWindow = new Proxy(fakeTarget, {
      get(target, prop) {
        if (prop === 'ConfigStudio') return scopedBridge;
        const val = Reflect.get(target, prop, target);
        if (typeof val === 'function') {
          return val.prototype ? val : val.bind(target);
        }
        return val;
      },
    });

    expect(scopedWindow.ConfigStudio).toBe(scopedBridge);
    expect(scopedWindow.crypto).toEqual({ subtle: true });
    expect(scopedWindow.greet('ok')).toBe('ok:true');
    const ev = new scopedWindow.CustomEvent('test-ev', { detail: 42 });
    expect(ev.detail).toBe(42);
  });

  it('dispatches cs:remote-endpoint-changed only when endpoint changes, not on TOTP token refresh', () => {
    const listener = vi.fn();
    window.addEventListener('cs:remote-endpoint-changed', listener);
    try {
      setRemoteEndpoint('http://10.0.0.5:8085', 'token-1');
      expect(listener).toHaveBeenCalledTimes(1);
      expect(getRemoteEndpoint()).toEqual({ endpoint: 'http://10.0.0.5:8085', token: 'token-1' });

      // TOTP token rotation every 15s: same endpoint, new token
      setRemoteEndpoint('http://10.0.0.5:8085', 'token-2');
      expect(listener).toHaveBeenCalledTimes(1);
      expect(getRemoteEndpoint()).toEqual({ endpoint: 'http://10.0.0.5:8085', token: 'token-2' });

      // Switching back to local (null) should dispatch
      setRemoteEndpoint(null, '');
      expect(listener).toHaveBeenCalledTimes(2);
    } finally {
      window.removeEventListener('cs:remote-endpoint-changed', listener);
    }
  });
});
