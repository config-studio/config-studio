import { LogEntryItem } from '@config-studio/ui';
import { webFetch } from './api/client';

export interface LogStreamSession {
  id: string;
  title: string;
  source: string;
  cmd: string;
  hostId?: string;
  sudo?: boolean;
  tail?: number;
  status: 'connecting' | 'connected' | 'paused' | 'error' | 'closed';
  errorMessage?: string;
  entries: LogEntryItem[];
  abortController?: AbortController;
}

export interface OpenLogStreamOptions {
  id?: string;
  title?: string;
  source?: string;
  cmd: string;
  hostId?: string;
  sudo?: boolean;
  tail?: number;
}

type LogStreamListener = (sessions: LogStreamSession[], activeId: string) => void;

const MAX_BUFFER_LINES = 2000;

class LogStreamService {
  private sessions: LogStreamSession[] = [];
  private activeSessionId: string = 'launcher';
  private listeners: Set<LogStreamListener> = new Set();

  public getSessions(): LogStreamSession[] {
    return this.sessions;
  }

  public getActiveSessionId(): string {
    return this.activeSessionId;
  }

  public setActiveSessionId(id: string): void {
    this.activeSessionId = id;
    this.notify();
  }

  public subscribe(fn: LogStreamListener): () => void {
    this.listeners.add(fn);
    fn(this.sessions, this.activeSessionId);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener([...this.sessions], this.activeSessionId);
    }
  }

  public openStream(opts: OpenLogStreamOptions): string {
    const id = opts.id || 'log-stream-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);

    // If session already exists, activate and reconnect if needed
    const existingIndex = this.sessions.findIndex((s) => s.id === id);
    if (existingIndex >= 0) {
      this.activeSessionId = id;
      const sess = this.sessions[existingIndex];
      if (sess.status === 'closed' || sess.status === 'error') {
        this.reconnect(id);
      } else {
        this.notify();
      }
      return id;
    }

    const title = opts.title || opts.source || opts.cmd.slice(0, 24);
    const source = opts.source || 'app';

    const newSession: LogStreamSession = {
      id,
      title,
      source,
      cmd: opts.cmd,
      hostId: opts.hostId,
      sudo: opts.sudo,
      tail: opts.tail,
      status: 'connecting',
      entries: [],
    };

    this.sessions.push(newSession);
    this.activeSessionId = id;
    this.connectEventSource(newSession);
    this.notify();

    return id;
  }

  private connectEventSource(session: LogStreamSession): void {
    if (session.abortController) {
      session.abortController.abort();
      session.abortController = undefined;
    }

    const params = new URLSearchParams();
    params.set('cmd', session.cmd);
    if (session.hostId) params.set('hostId', session.hostId);
    if (session.source) params.set('source', session.source);
    if (session.sudo) params.set('sudo', 'true');
    if (session.tail) params.set('tail', String(session.tail));

    const url = `/api/logs/stream?${params.toString()}`;
    const controller = new AbortController();
    session.abortController = controller;
    session.status = 'connecting';
    session.errorMessage = undefined;

    void this.consumeSSE(session, url, controller);
  }

  private async consumeSSE(
    session: LogStreamSession,
    url: string,
    controller: AbortController
  ): Promise<void> {
    try {
      const res = await webFetch(url, {
        headers: { Accept: 'text/event-stream' },
        signal: controller.signal,
      });

      if (!res.ok) {
        let msg = `HTTP ${res.status}`;
        try {
          const text = await res.text();
          if (text) {
            try {
              const parsed = JSON.parse(text);
              msg = parsed.error || parsed.message || text;
            } catch {
              msg = text;
            }
          }
        } catch {}
        session.status = 'error';
        session.errorMessage = msg;
        session.abortController = undefined;
        this.notify();
        return;
      }

      if (!res.body) {
        session.status = 'error';
        session.errorMessage = 'Поток ответа недоступен (empty body)';
        session.abortController = undefined;
        this.notify();
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let sepIdx: number;
        while ((sepIdx = buffer.indexOf('\n\n')) !== -1) {
          const block = buffer.slice(0, sepIdx);
          buffer = buffer.slice(sepIdx + 2);
          this.handleSSEBlock(session, block, controller);
          if (session.status === 'closed' || session.status === 'error') {
            return;
          }
        }
      }

      if (session.status === 'connecting' || session.status === 'connected') {
        session.status = 'closed';
        session.abortController = undefined;
        this.notify();
      }
    } catch (err: any) {
      if (controller.signal.aborted) return;
      session.status = 'error';
      session.errorMessage = err?.message || 'Потеряно соединение с потоком логов';
      session.abortController = undefined;
      this.notify();
    }
  }

  private handleSSEBlock(
    session: LogStreamSession,
    block: string,
    controller: AbortController
  ): void {
    let eventName = 'message';
    const dataLines: string[] = [];

    for (const rawLine of block.split(/\r?\n/)) {
      if (rawLine.startsWith('event:')) {
        eventName = rawLine.slice(6).trim();
      } else if (rawLine.startsWith('data:')) {
        dataLines.push(rawLine.slice(5).trimStart());
      }
    }

    const dataStr = dataLines.join('\n');
    if (eventName === 'ready') {
      session.status = 'connected';
      this.notify();
    } else if (eventName === 'log') {
      try {
        const entry = JSON.parse(dataStr) as LogEntryItem;
        session.entries.push(entry);
        if (session.entries.length > MAX_BUFFER_LINES) {
          session.entries.splice(0, session.entries.length - MAX_BUFFER_LINES);
        }
        this.notify();
      } catch (err) {
        console.warn('[LogStream] Failed to parse log event:', err);
      }
    } else if (eventName === 'end') {
      session.status = 'closed';
      try {
        const data = JSON.parse(dataStr);
        if (data.error) {
          session.errorMessage = data.error;
          session.status = 'error';
        }
      } catch (_) {}
      controller.abort();
      session.abortController = undefined;
      this.notify();
    }
  }

  public closeStream(id: string): void {
    const idx = this.sessions.findIndex((s) => s.id === id);
    if (idx === -1) return;

    const sess = this.sessions[idx];
    if (sess.abortController) {
      sess.abortController.abort();
      sess.abortController = undefined;
    }

    this.sessions.splice(idx, 1);

    if (this.activeSessionId === id) {
      if (this.sessions.length > 0) {
        this.activeSessionId = this.sessions[this.sessions.length - 1].id;
      } else {
        this.activeSessionId = 'launcher';
      }
    }

    this.notify();
  }

  public clear(id: string): void {
    const sess = this.sessions.find((s) => s.id === id);
    if (sess) {
      sess.entries = [];
      this.notify();
    }
  }

  public reconnect(id: string): void {
    const sess = this.sessions.find((s) => s.id === id);
    if (sess) {
      sess.entries = [];
      this.connectEventSource(sess);
      this.notify();
    }
  }
}

export const logStreamService = new LogStreamService();
