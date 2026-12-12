import { api } from '../api';
import { sshHostService } from '../sshHosts';
import { ExecTarget, TargetExecOutput } from '../../types';
import type { PluginLoader } from '../pluginLoader';

export function createTargetsBridge(
  mgr: PluginLoader,
  getOptionalService: (serviceName: string, consumerPluginId: string) => Promise<any>
) {
  const exec = async (req: {
    pluginId: string;
    command: string;
    args?: string[];
    cwd?: string;
  }) => {
    const res = await api.execPluginCommand(
      req.pluginId,
      req.command,
      req.args || [],
      req.cwd,
      false
    );
    if (res.requiresConfirm) {
      const ok = await mgr.confirmHandler(
        `${req.command} ${(req.args || []).join(' ')}`
      );
      if (!ok) throw new Error('Command execution denied by user');
      return await api.execPluginCommand(
        req.pluginId,
        req.command,
        req.args || [],
        req.cwd,
        true
      );
    }
    return res;
  };

  return {
    exec,
    targets: {
      list: async (pluginId?: string, opts?: { localLabel?: string }): Promise<ExecTarget[]> => {
        const targets: ExecTarget[] = [
          { mode: 'local', label: opts?.localLabel || 'Локальная машина (Local)' },
        ];
        try {
          const fleet = pluginId
            ? await getOptionalService('fleet-manager', pluginId)
            : null;
          if (fleet && typeof fleet.getServers === 'function') {
            for (const srv of (await fleet.getServers()) || []) {
              if (srv.id === 'localhost') continue;
              if (srv.connection?.agent?.enabled && srv.connection.agent.url) {
                targets.push({
                  mode: 'agent',
                  hostId: srv.id,
                  agentUrl: srv.connection.agent.url,
                  label: `⚡ Agent: ${srv.name || srv.id}`,
                });
              } else if (srv.connection?.ssh?.enabled) {
                targets.push({
                  mode: 'ssh',
                  hostId: srv.id,
                  label: `🔑 SSH: ${srv.name || srv.id}`,
                });
              }
            }
          }
        } catch (_) {}

        try {
          for (const h of sshHostService.list()) {
            if (!targets.some((t) => t.hostId === h.id)) {
              targets.push({
                mode: 'ssh',
                hostId: h.id,
                label: `🔑 SSH: ${h.name || h.host}`,
              });
            }
          }
        } catch (_) {}

        return targets;
      },

      exec: async (
        pluginId: string,
        target: ExecTarget,
        command: string,
        opts?: { timeoutSec?: number; cwd?: string }
      ): Promise<TargetExecOutput> => {
        const startedAt = Date.now();
        if (!target || target.mode === 'local') {
          const res = await exec({
            pluginId,
            command: 'sh',
            args: ['-c', command],
            cwd: opts?.cwd,
          });
          return {
            exitCode: res?.exitCode ?? 0,
            stdout: res?.stdout || '',
            stderr: res?.stderr || '',
            durationMs: res?.durationMs ?? Date.now() - startedAt,
            error: res?.error,
          };
        }

        if (target.mode === 'agent' && target.agentUrl) {
          return api.execRemotePluginCommand(
            target.agentUrl,
            pluginId,
            'sh',
            ['-c', command],
            opts?.cwd,
            true
          );
        }

        if (!target.hostId) {
          return {
            exitCode: 1,
            stdout: '',
            stderr: 'Host ID is required for SSH execution',
            durationMs: Date.now() - startedAt,
            error: 'Host ID is required for SSH execution',
          };
        }

        return api.execSSH(target.hostId, command, opts?.timeoutSec ?? 30);
      },
    },

    startProcess: async (req: {
      pluginId: string;
      mode?: 'process' | 'static';
      command?: string;
      args?: string[];
      cwd?: string;
      rootId?: string;
      port?: number;
      autoPort?: boolean;
      waitReady?: boolean;
    }) => {
      try {
        return await api.startPluginProcess({
          ...req,
          args: req.args || [],
          confirmed: false,
        });
      } catch (err: any) {
        if (err.message && err.message.includes('needs confirmation')) {
          const cmdLabel = req.command || req.mode || 'process';
          const ok = await mgr.confirmHandler(
            `${cmdLabel} ${(req.args || []).join(' ')}`.trim()
          );
          if (!ok) throw new Error('Process launch denied by user');
          return await api.startPluginProcess({
            ...req,
            args: req.args || [],
            confirmed: true,
          });
        }
        throw err;
      }
    },

    stopProcess: async (procId: string) => {
      await api.stopPluginProcess(procId);
    },

    listProcesses: async () => {
      return await api.getPluginProcesses();
    },

    getProcessLogs: async (procId: string) => {
      return await api.getPluginProcessLogs(procId);
    },
  };
}
