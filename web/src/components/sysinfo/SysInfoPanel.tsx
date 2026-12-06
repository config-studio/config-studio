import React from 'react';
import {
  Cpu,
  Layers,
  HardDrive,
  Clock,
  Server,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { SysInfoState, formatBytes, formatUptime } from '../../services/sysinfo';
import { Callout, StatCard, StatGrid } from '@config-studio/ui';
import { translations } from '../../utils/i18n';

interface SysInfoPanelProps {
  state: SysInfoState;
  onRefresh?: () => void;
  language?: string;
  accentColor?: string;
  showHeader?: boolean;
}

export const SysInfoPanel: React.FC<SysInfoPanelProps> = ({
  state,
  onRefresh,
  language = 'ru',
  showHeader = false,
}) => {
  const t = (translations as any)[language] || translations.ru;
  const { metrics, loading, error, activeNodeName } = state;

  return (
    <div className="space-y-3.5 max-w-4xl mx-auto text-xs text-[var(--text-primary)]">
      {showHeader && (
        <div className="flex items-center justify-between pb-2 border-b border-base-border">
          <div className="flex items-center space-x-2">
            <div className="p-1 rounded-md bg-emerald-500/10 text-emerald-500">
              <Server size={14} />
            </div>
            <div>
              <span className="font-semibold">{t.sysinfoTitle || 'Мониторинг узла'}</span>
              <span className="ml-2 font-mono text-[11px] text-[var(--text-muted)]">
                {activeNodeName}
              </span>
            </div>
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="p-1 rounded hover:bg-base-surface-hover/80 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition"
              title={t.sysinfoRefresh || 'Обновить'}
            >
              <RefreshCw size={13} className={loading ? 'animate-spin text-emerald-500' : ''} />
            </button>
          )}
        </div>
      )}

      {error && (
        <Callout
          variant="error"
          title={t.sysinfoOffline || 'Узел недоступен'}
          icon={<AlertTriangle size={15} />}
        >
          {error}
        </Callout>
      )}

      {metrics ? (
        <>
          {/* Top Row: CPU & RAM Cards */}
          <StatGrid cols={2}>
            <StatCard
              icon={<Cpu size={14} className="text-blue-500 dark:text-blue-400" />}
              label={t.sysinfoCpu || 'ЦП (CPU)'}
              value={`${(metrics.cpuPercent ?? 0).toFixed(1)}%`}
              progress={metrics.cpuPercent ?? 0}
              metaLeft="Load Avg (1m, 5m, 15m):"
              metaRight={(metrics.loadAvg || []).map((l) => (l ?? 0).toFixed(2)).join(', ') || 'N/A'}
            />

            <StatCard
              icon={<Layers size={14} className="text-purple-500 dark:text-purple-400" />}
              label={t.sysinfoRam || 'ОЗУ (RAM)'}
              value={`${(metrics.memory?.usedPercent ?? 0).toFixed(1)}%`}
              progress={metrics.memory?.usedPercent ?? 0}
              metaLeft={`${formatBytes(metrics.memory?.usedBytes ?? 0)} / ${formatBytes(metrics.memory?.totalBytes ?? 0)}`}
              metaRight={
                <span className="text-emerald-500">
                  {formatBytes(metrics.memory?.availableBytes ?? 0)} {t.sysinfoFree || 'free'}
                </span>
              }
            />
          </StatGrid>

          {/* Uptime Banner */}
          <div className="p-3 rounded-xl bg-base-surface/80 border border-base-border flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2 text-[var(--text-muted)]">
              <Clock size={14} className="text-emerald-500" />
              <span>{t.sysinfoUptime || 'Время непрерывной работы (Uptime)'}:</span>
            </div>
            <div className="font-mono font-bold text-[var(--text-primary)] flex items-center space-x-1.5">
              <CheckCircle2 size={13} className="text-emerald-500" />
              <span>{formatUptime(metrics.uptimeSec)}</span>
            </div>
          </div>

          {/* Disks Partition Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-primary)] px-0.5">
              <span className="flex items-center space-x-1.5">
                <HardDrive size={14} className="text-cyan-500" />
                <span>{t.sysinfoDisk || 'Дисковые накопители'}</span>
              </span>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                {(metrics.disks || []).length} {(metrics.disks || []).length === 1 ? 'mount' : 'mounts'}
              </span>
            </div>

            <StatGrid cols={2}>
              {(metrics.disks || []).map((d, idx) => (
                <StatCard
                  key={d.mountPoint || idx}
                  dense
                  label={<span className="font-bold text-[var(--text-primary)] font-mono">{d.mountPoint}</span>}
                  value={`${(d.usedPercent ?? 0).toFixed(1)}%`}
                  progress={d.usedPercent ?? 0}
                  metaLeft={`${formatBytes(d.usedBytes)} ${t.sysinfoUsed || 'used'}`}
                  metaRight={`${formatBytes(d.availableBytes)} ${t.sysinfoFree || 'free'} / ${formatBytes(d.totalBytes)}`}
                />
              ))}
            </StatGrid>
          </div>
        </>
      ) : (
        <div className="py-10 text-center text-[var(--text-muted)] text-xs">
          {loading ? (
            <div className="flex flex-col items-center space-y-2">
              <RefreshCw size={20} className="animate-spin text-emerald-500" />
              <span>Опрос метрик узла...</span>
            </div>
          ) : (
            <span>Нет данных телеметрии</span>
          )}
        </div>
      )}
    </div>
  );
};
