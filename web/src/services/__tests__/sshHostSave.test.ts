import { describe, it, expect, vi, afterEach } from 'vitest';
import { sshHostService } from '../sshHosts';

describe('SSHHostService.save', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('preserves original host id in cache and POST /api/hosts when matching existing host by host/user/port', async () => {
    const initialHosts = [
      { id: 'core-orig-id', name: 'Prod DB', host: '10.0.0.20', port: 22, user: 'root' },
    ];

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === '/api/hosts' && (!init?.method || init.method === 'GET')) {
        return new Response(JSON.stringify(initialHosts), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url === '/api/hosts' && init?.method === 'POST') {
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response('{}', { status: 404 });
    });

    await sshHostService.reload();

    await sshHostService.save({
      id: 'plugin-slug-id',
      name: 'Prod DB Updated',
      host: '10.0.0.20',
      port: 22,
      user: 'root',
      authType: 'private_key',
    });

    const postCall = fetchMock.mock.calls.find(
      ([url, init]) => String(url) === '/api/hosts' && init?.method === 'POST'
    );
    expect(postCall).toBeTruthy();
    const sentBody = JSON.parse(String(postCall![1]?.body));
    expect(sentBody.id).toBe('core-orig-id');

    const cached = sshHostService.list();
    expect(cached.some((h) => h.id === 'core-orig-id')).toBe(true);
    expect(cached.some((h) => h.id === 'plugin-slug-id')).toBe(false);
  });
});
