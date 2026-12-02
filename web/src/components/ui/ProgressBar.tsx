import React from 'react';

export type ProgressBarVariant = 'accent' | 'success' | 'warning' | 'error' | 'info' | 'auto';
export type ProgressBarSize = 'xs' | 'sm' | 'md';

export interface ProgressBarProps {
  value: number;
  max?: number;
  label?: React.ReactNode;
  valueLabel?: React.ReactNode;
  showValue?: boolean;
  variant?: ProgressBarVariant;
  size?: ProgressBarSize;
  warnThreshold?: number;
  criticalThreshold?: number;
  className?: string;
}

const sizeHeights: Record<ProgressBarSize, string> = {
  xs: 'h-1',
  sm: 'h-1.5',
  md: 'h-2.5',
};

const barColors: Record<Exclude<ProgressBarVariant, 'auto'>, string> = {
  accent: 'bg-accent',
  success: 'bg-emerald-500',
  warning: 'bg-amber-400',
  error: 'bg-rose-500',
  info: 'bg-sky-500',
};

/**
 * Resolve fill color either explicitly or by warning/critical percentage thresholds.
 */
export function resolveProgressVariant(
  pct: number,
  variant: ProgressBarVariant = 'accent',
  warnThreshold = 75,
  criticalThreshold = 90
): Exclude<ProgressBarVariant, 'auto'> {
  if (variant !== 'auto') return variant;
  if (pct >= criticalThreshold) return 'error';
  if (pct >= warnThreshold) return 'warning';
  return 'success';
}

/**
 * Linear progress/utilization bar with optional header label and threshold coloring.
 */
export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  label,
  valueLabel,
  showValue = false,
  variant = 'accent',
  size = 'sm',
  warnThreshold = 75,
  criticalThreshold = 90,
  className = '',
}) => {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.min(100, Math.max(0, (value / safeMax) * 100));
  const resolved = resolveProgressVariant(pct, variant, warnThreshold, criticalThreshold);
  const displayedValue = valueLabel !== undefined ? valueLabel : showValue ? `${pct.toFixed(0)}%` : null;

  return (
    <div className={`w-full space-y-1 ${className}`}>
      {(label !== undefined || displayedValue !== null) && (
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="text-[var(--text-muted)] truncate">{label}</span>
          {displayedValue !== null && (
            <span className="font-mono font-semibold text-[var(--text-secondary)] shrink-0">
              {displayedValue}
            </span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        className={`w-full bg-black/10 dark:bg-white/10 rounded-full overflow-hidden ${sizeHeights[size]}`}
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColors[resolved]}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

ProgressBar.displayName = 'ProgressBar';
