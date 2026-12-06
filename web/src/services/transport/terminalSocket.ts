import { SSHHost } from '../../types';

export interface TerminalSocketHandlers {
  onOpen?: () => void;
  onMessage: (data: string | ArrayBuffer) => void;
  onError?: () => void;
  onClose?: () => void;
}

export function buildSshWebSocketUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/api/ssh/ws?web=1`;
}

export function createSshTerminalSocket(
  host: SSHHost,
  cols: number,
  rows: number,
  handlers: TerminalSocketHandlers
): { ws: WebSocket; url: string } {
  const url = buildSshWebSocketUrl();
  const ws = new WebSocket(url);
  ws.binaryType = 'arraybuffer';

  ws.onopen = () => {
    ws.send(
      JSON.stringify({
        type: 'init',
        host: host.host,
        port: host.port || 22,
        user: host.user,
        authType: host.authType || 'password',
        password: host.password,
        privateKey: host.privateKey,
        passphrase: host.passphrase,
        identityId: host.identityId,
        cols: cols || 80,
        rows: rows || 24,
      })
    );
    handlers.onOpen?.();
  };

  ws.onmessage = (event) => {
    handlers.onMessage(event.data);
  };

  ws.onerror = () => {
    handlers.onError?.();
  };

  ws.onclose = () => {
    handlers.onClose?.();
  };

  return { ws, url };
}
