import { describe, it, expect, beforeEach, vi } from 'vitest';

const apiMocks = vi.hoisted(() => ({
  execPluginCommand: vi.fn(),
  execRemotePluginCommand: vi.fn(),
  execSSH: vi.fn(),
}));

const sshHostsMock = vi.hoisted(() => ({
  list: vi.fn(() => []),
}));

vi.mock('../api', () => ({
  api: apiMocks,
  setRemoteEndpoint: vi.fn(),
}));

vi.mock('../sshHosts', () => ({
  sshHostService: sshHostsMock,
}));

import { setupGlobalAPI } from '../pluginBridge';

function createFakeMgr(overrides: Record<string, unknown> = {}) {
  return {
    plugins: [
      {
        id: 'servers',
        providesServices: ['fleet-manager'],
      },
      {
        id: 'crontab-plugin',
        optionalDependencies: { servers: '*' },
        permissions: ['service:fleet-manager'],
      },
      {
        id: 'unprivileged-plugin',
        permissions: [],
      },
    ],
    registeredServices: new Map(),
    confirmHandler: vi.fn(async () => true),
    notificationHandler: vi.fn(),
    toolbarButtons: [],
    splitPanels: [],
    bottomPanels: [],
    headerItems: [],
    onFileOpenCallbacks: [],
    onFileSaveCallbacks: [],
    queuedCompletionProviders: [],
    outlineProviders: new Map(),
    pluginSettingsPanels: new Map(),
    languageChangeCallbacks: new Set(),
    currentLanguage: 'ru',
    notify: vi.fn(),
    ...overrides,
  } as any;
}

describe('pluginBridge targets & sandbox', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sshHostsMock.list.mockReturnValue([]);
  });

  it('freezes sensitive bridge namespaces including targets', () => {
    const mgr = createFakeMgr();
    setupGlobalAPI(mgr);
    const cs = (window as any).ConfigStudio;

    expect(cs).toBeDefined();
    expect(Object.isFrozen(cs.targets)).toBe(true);
    expect(Object.isFrozen(cs.ui)).toBe(true);
    expect(Object.isFrozen(cs.fs)).toBe(true);
    expect(Object.isFrozen(cs.services)).toBe(true);
  });

  it('targets.list merges local, fleet-manager agent/ssh servers, and deduplicated sshHosts', async () => {
    const mgr = createFakeMgr();
    setupGlobalAPI(mgr);
    const cs = (window as any).ConfigStudio;

    cs.services.register(
      'fleet-manager',
      {
        getServers: () => [
          { id: 'localhost', name: 'Local Ignore' },
          {
            id: 'srv-1',
            name: 'Prod Web',
            connection: { agent: { enabled: true, url: 'https://agent.local:9000' } },
          },
          {
            id: 'srv-2',
            name: 'Staging SSH',
            connection: { ssh: { enabled: true } },
          },
        ],
      },
      'servers'
    );

    sshHostsMock.list.mockReturnValue([
      { id: 'srv-2', name: 'Duplicate SSH Should Skip', host: '10.0.0.2' },
      { id: 'ssh-3', name: 'Legacy Bastion', host: '10.0.0.3' },
    ] as any);

    const targets = await cs.targets.list('crontab-plugin', { localLabel: 'This Host' });
    expect(targets).toEqual([
      { mode: 'local', label: 'This Host' },
      { mode: 'agent', hostId: 'srv-1', agentUrl: 'https://agent.local:9000', label: '⚡ Agent: Prod Web' },
      { mode: 'ssh', hostId: 'srv-2', label: '🔑 SSH: Staging SSH' },
      { mode: 'ssh', hostId: 'ssh-3', label: '🔑 SSH: Legacy Bastion' },
    ]);
  });

  it('targets.list falls back gracefully when plugin lacks fleet-manager access', async () => {
    const mgr = createFakeMgr();
    setupGlobalAPI(mgr);
    const cs = (window as any).ConfigStudio;

    cs.services.register(
      'fleet-manager',
      {
        getServers: () => [{ id: 'srv-1', name: 'Hidden', connection: { ssh: { enabled: true } } }],
      },
      'servers'
    );
    sshHostsMock.list.mockReturnValue([{ id: 'ssh-1', name: 'Direct SSH', host: '1.2.3.4' }] as any);

    const targets = await cs.targets.list('unprivileged-plugin');
    expect(targets).toEqual([
      { mode: 'local', label: 'Локальная машина (Local)' },
      { mode: 'ssh', hostId: 'ssh-1', label: '🔑 SSH: Direct SSH' },
    ]);
  });

  it('targets.exec routes local commands through confirm flow and agent/ssh through remote APIs', async () => {
    const mgr = createFakeMgr();
    setupGlobalAPI(mgr);
    const cs = (window as any).ConfigStudio;

    apiMocks.execPluginCommand
      .mockResolvedValueOnce({ requiresConfirm: true, exitCode: 0, stdout: '', stderr: '' })
      .mockResolvedValueOnce({ exitCode: 0, stdout: 'cron-ok\n', stderr: '', durationMs: 12 });

    const localRes = await cs.targets.exec(
      'crontab-plugin',
      { mode: 'local', label: 'Local' },
      'crontab -l',
      { cwd: '/tmp' }
    );
    expect(mgr.confirmHandler).toHaveBeenCalledTimes(1);
    expect(apiMocks.execPluginCommand).toHaveBeenNthCalledWith(2, 'crontab-plugin', 'sh', ['-c', 'crontab -l'], '/tmp', true);
    expect(localRes).toEqual({
      exitCode: 0,
      stdout: 'cron-ok\n',
      stderr: '',
      durationMs: 12,
      error: undefined,
    });

    mgr.confirmHandler.mockResolvedValueOnce(false);
    apiMocks.execPluginCommand.mockResolvedValueOnce({ requiresConfirm: true, exitCode: 0, stdout: '', stderr: '' });
    await expect(
      cs.targets.exec('crontab-plugin', { mode: 'local', label: 'Local' }, 'rm -rf /')
    ).rejects.toThrow(/denied/i);

    apiMocks.execRemotePluginCommand.mockResolvedValueOnce({
      exitCode: 0,
      stdout: 'agent-ok',
      stderr: '',
      durationMs: 8,
    });
    const agentRes = await cs.targets.exec(
      'crontab-plugin',
      { mode: 'agent', label: 'Agent', agentUrl: 'http://10.0.0.5:8080' },
      'uname -a'
    );
    expect(apiMocks.execRemotePluginCommand).toHaveBeenCalledWith(
      'http://10.0.0.5:8080',
      'crontab-plugin',
      'sh',
      ['-c', 'uname -a'],
      undefined,
      true
    );
    expect(agentRes.stdout).toBe('agent-ok');

    const missingSsh = await cs.targets.exec('crontab-plugin', { mode: 'ssh', label: 'Broken SSH' }, 'ls');
    expect(missingSsh.exitCode).toBe(1);
    expect(missingSsh.error).toContain('Host ID is required');

    apiMocks.execSSH.mockResolvedValueOnce({ exitCode: 0, stdout: 'ssh-ok', stderr: '' });
    const sshRes = await cs.targets.exec(
      'crontab-plugin',
      { mode: 'ssh', hostId: 'ssh-1', label: 'SSH' },
      'docker ps',
      { timeoutSec: 15 }
    );
    expect(apiMocks.execSSH).toHaveBeenCalledWith('ssh-1', 'docker ps', 15);
    expect(sshRes.stdout).toBe('ssh-ok');
  });
});
