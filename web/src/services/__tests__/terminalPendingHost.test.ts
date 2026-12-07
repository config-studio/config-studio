import { describe, it, expect } from 'vitest';
import {
  setPendingTerminalHost,
  consumePendingTerminalHost,
  resolveTerminalHost,
} from '../sshHosts';

describe('Terminal Pending Host Queue', () => {
  it('stores and consumes pending terminal host payload once without duplicates', () => {
    setPendingTerminalHost({ id: 'srv-1', host: '10.0.0.1', user: 'root', port: 22 });
    const first = consumePendingTerminalHost();
    expect(first).toEqual({ id: 'srv-1', host: '10.0.0.1', user: 'root', port: 22 });

    // Second consume must return null
    expect(consumePendingTerminalHost()).toBeNull();
  });

  it('resolves terminal host by id or (host, user, port)', () => {
    const hosts = [
      { id: 'h-1', name: 'One', host: '10.0.0.10', port: 22, user: 'root', authType: 'private_key' as const },
      { id: 'h-2', name: 'Two', host: '10.0.0.10', port: 2222, user: 'deploy', authType: 'private_key' as const },
    ];
    expect(resolveTerminalHost({ id: 'h-2' }, hosts)?.id).toBe('h-2');
    expect(resolveTerminalHost({ host: '10.0.0.10', port: 2222, user: 'deploy' }, hosts)?.id).toBe('h-2');
    expect(resolveTerminalHost({ host: '10.0.0.10' }, hosts)?.id).toBe('h-1');
  });
});
