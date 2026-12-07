import { SSHHost } from '../types';
import { webFetch } from './api/client';

const HOSTS_STORAGE_KEY = 'cs_ssh_hosts_v1';
const LAST_HOST_KEY = 'cs_ssh_last_host_id';
const LAST_PATH_KEY_PREFIX = 'cs_sftp_last_path_';

type HostChangeListener = (hosts: SSHHost[]) => void;

class SSHHostService {
  private listeners: Set<HostChangeListener> = new Set();
  private cachedHosts: SSHHost[] | null = null;
  private isFetching = false;
  private hasInitialized = false;

  constructor() {
    this.init();
  }

  private async init(): Promise<void> {
    if (this.hasInitialized) return;
    this.hasInitialized = true;

    // 1. Initial background fetch from backend Core Host Storage
    await this.fetchFromServer();

    // 2. One-time client migration: if old localStorage hosts exist, push to core backend
    try {
      const localData = localStorage.getItem(HOSTS_STORAGE_KEY);
      if (localData) {
        const localList: SSHHost[] = JSON.parse(localData);
        if (Array.isArray(localList) && localList.length > 0) {
          for (const h of localList) {
            if (h && (h.host || (h as any).address)) {
              await this.save(h);
            }
          }
        }
        localStorage.removeItem(HOSTS_STORAGE_KEY);
      }
    } catch (e) {
      console.warn('[SSHHostService] Local migration check error:', e);
    }
  }

  public async fetchFromServer(): Promise<SSHHost[]> {
    if (this.isFetching) return this.cachedHosts || [];
    this.isFetching = true;
    try {
      const res = await webFetch('/api/hosts');
      if (res.ok) {
        const data: SSHHost[] = await res.json();
        this.cachedHosts = Array.isArray(data) ? data : [];
        this.notify();
      }
    } catch (err) {
      console.error('[SSHHostService] Failed to fetch hosts from server:', err);
    } finally {
      this.isFetching = false;
    }
    return this.cachedHosts || [];
  }

  public list(): SSHHost[] {
    if (this.cachedHosts === null) {
      this.cachedHosts = [];
      this.fetchFromServer();
    }
    return this.cachedHosts || [];
  }

  public get(id: string): SSHHost | undefined {
    return this.list().find((h) => h.id === id);
  }

  private isSameHost(a: SSHHost, b: SSHHost): boolean {
    if (!a || !b) return false;
    if (a.id && b.id && (a.id === b.id || a.id === `host-${b.id}` || b.id === `host-${a.id}`)) return true;
    const aHost = (a.host || (a as any).address || '').toLowerCase().trim();
    const bHost = (b.host || (b as any).address || '').toLowerCase().trim();
    if (!aHost || !bHost) return false;
    const aUser = (a.user || (a as any).username || '').toLowerCase().trim();
    const bUser = (b.user || (b as any).username || '').toLowerCase().trim();
    const aPort = a.port || 22;
    const bPort = b.port || 22;
    return aHost === bHost && aUser === bUser && aPort === bPort;
  }

  public async save(host: SSHHost): Promise<void> {
    if (!host.id) {
      host.id = 'host-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    }
    if (!host.createdAt) {
      host.createdAt = new Date().toISOString();
    }

    // Optimistic local update
    const current = [...this.list()];
    const index = current.findIndex((h) => this.isSameHost(h, host));
    let hostToSave: SSHHost = host;
    if (index >= 0) {
      hostToSave = { ...current[index], ...host, id: current[index].id };
      current[index] = hostToSave;
    } else {
      current.push(hostToSave);
    }
    this.cachedHosts = current;
    this.notify();

    // Persist to Core Host Storage
    try {
      const res = await webFetch('/api/hosts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(hostToSave),
      });
      if (res.ok) {
        await this.fetchFromServer();
      }
    } catch (e) {
      console.error('[SSHHostService] Server save failed:', e);
    }
  }

  public async delete(id: string): Promise<void> {
    // Optimistic delete
    this.cachedHosts = this.list().filter((h) => h.id !== id);
    this.notify();

    try {
      await webFetch(`/api/hosts/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    } catch (e) {
      console.error('[SSHHostService] Server delete failed:', e);
    }
  }

  public getLastActiveHostId(): string | null {
    return localStorage.getItem(LAST_HOST_KEY);
  }

  public setLastActiveHostId(id: string): void {
    localStorage.setItem(LAST_HOST_KEY, id);
  }

  public getLastSftpPath(hostId: string): string {
    return localStorage.getItem(LAST_PATH_KEY_PREFIX + hostId) || '/';
  }

  public setLastSftpPath(hostId: string, path: string): void {
    localStorage.setItem(LAST_PATH_KEY_PREFIX + hostId, path);
  }

  public subscribe(listener: HostChangeListener): () => void {
    this.listeners.add(listener);
    if (this.cachedHosts !== null) {
      try {
        listener(this.cachedHosts);
      } catch (err) {
        console.error('[SSHHostService] Initial listener call error:', err);
      }
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  public async reload(): Promise<SSHHost[]> {
    return this.fetchFromServer();
  }

  // OpenSSH Interoperability APIs
  public async exportOpenSSH(): Promise<string> {
    const res = await webFetch('/api/hosts/export/openssh');
    if (!res.ok) throw new Error('Failed to export OpenSSH configuration');
    return res.text();
  }

  public async importOpenSSH(content: string): Promise<any> {
    const res = await webFetch('/api/hosts/import/openssh', {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
      },
      body: content,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Import failed' }));
      throw new Error(err.error || 'Failed to import OpenSSH configuration');
    }
    const result = await res.json();
    await this.fetchFromServer();
    return result;
  }

  // Portable Secrets Vault & Full Fleet Backup APIs
  public async exportPortableSecrets(passphrase: string): Promise<Blob> {
    const res = await webFetch('/api/secrets/export-portable', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ passphrase }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Export failed' }));
      throw new Error(err.error || 'Failed to export secrets backup');
    }
    return res.blob();
  }

  public async importPortableSecrets(file: Blob, passphrase: string): Promise<any> {
    const res = await webFetch('/api/secrets/import-portable', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-Passphrase': passphrase,
      },
      body: file,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Import failed' }));
      throw new Error(err.error || 'Failed to import secrets backup');
    }
    return res.json();
  }

  private notify(): void {
    const hosts = this.cachedHosts || [];
    this.listeners.forEach((l) => {
      try {
        l(hosts);
      } catch (err) {
        console.error('[SSHHostService] Listener error:', err);
      }
    });
  }
}

export const sshHostService = new SSHHostService();

/**
 * Finds or registers an SSH host from an event payload and activates it as the last active SFTP host.
 */
export function resolveAndActivateSftpHost(detail: any): SSHHost | null {
  if (!detail) return null;
  const matchHost = (h: SSHHost) =>
    h.id === detail.id || (h.host === detail.host && h.user === (detail.user || 'root'));
  let targetHost = sshHostService.list().find(matchHost);
  if (!targetHost && detail.host) {
    sshHostService.save(detail);
    targetHost = sshHostService.list().find(matchHost);
  }
  if (targetHost) {
    sshHostService.setLastActiveHostId(targetHost.id);
    return targetHost;
  }
  return null;
}

let pendingTerminalHost: any | null = null;

/**
 * Stores a host payload to be consumed when the terminal dock mounts or handles cs:open-ssh-terminal.
 */
export function setPendingTerminalHost(detail: any): void {
  pendingTerminalHost = detail ?? null;
}

/**
 * Consumes and clears the pending terminal host payload (one-shot).
 */
export function consumePendingTerminalHost(): any | null {
  const val = pendingTerminalHost;
  pendingTerminalHost = null;
  return val;
}

/**
 * Resolves a terminal host payload against registered SSH hosts by id, (host, user, port), or host.
 */
export function resolveTerminalHost(detail: any, hosts: SSHHost[] = sshHostService.list()): SSHHost | undefined {
  if (!detail) return undefined;
  if (detail.id) {
    const byId = hosts.find((h) => h.id === detail.id);
    if (byId) return byId;
  }
  if (detail.host) {
    const targetHost = String(detail.host).trim().toLowerCase();
    const targetUser = String(detail.user || 'root').trim().toLowerCase();
    const targetPort = Number(detail.port) || 22;
    const exact = hosts.find(
      (h) =>
        (h.host || '').trim().toLowerCase() === targetHost &&
        (h.user || 'root').trim().toLowerCase() === targetUser &&
        (Number(h.port) || 22) === targetPort
    );
    if (exact) return exact;
    return hosts.find((h) => (h.host || '').trim().toLowerCase() === targetHost);
  }
  return undefined;
}
