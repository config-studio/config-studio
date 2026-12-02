import React from 'react';
import { ProgressBar, ProgressBarVariant, resolveProgressVariant } from './ProgressBar';

export type StatCardTone = 'neutral' | 'accent' | 'success' | 'warning' | 'error' | 'info';

export interface StatCardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  label: React.ReactNode;
  value: React.ReactNode;
  icon?: React.ReactNode;
  subtitle?: React.ReactNode;
  metaLeft?: React.ReactNode;
  metaRight?: React.ReactNode;
  footer?: React.ReactNode;
  tone?: StatCardTone;
  progress?: number;
  progressVariant?: ProgressBarVariant;
  dense?: boolean;
  interactive?: boolean;
  className?: string;
}

const toneValueColors: Record<StatCardTone, string> = {
  neutral: 'text-[var(--text-primary)]',
  accent: 'text-accent',
  success: 'text-emerald-600 dark:text-emerald-400',
  warning: 'text-amber-600 dark:text-amber-400',
  error: 'text-rose-600 dark:text-rose-400',
  info: 'text-sky-600 dark:text-sky-400',
};

const toneContainerBorders: Record<StatCardTone, string> = {
  neutral: 'border-base-border',
  accent: 'border-accent/30',
  success: 'border-emerald-500/25',
  warning: 'border-amber-500/30',
  error: 'border-rose-500/35',
  info: 'border-sky-500/30',
};

/**
 * Compact metric / KPI card supporting optional status tone, progress meter,
 * subtitle, and footer metadata row.
 */
export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  subtitle,
  metaLeft,
  metaRight,
  footer,
  tone = 'neutral',
  progress,
  progressVariant = 'auto',
  dense = false,
  interactive = false,
  className = '',
  children,
  ...props
}) => {
  const effectiveTone: StatCardTone =
    tone === 'neutral' && progress !== undefined && progressVariant === 'auto'
      ? resolveProgressVariant(progress, 'auto')
      : tone;

  return (
    <div
      className={`${dense ? 'p-3' : 'p-3.5'} rounded-xl bg-black/5 dark:bg-black/30 border ${
        toneContainerBorders[effectiveTone]
      } ${interactive ? 'cursor-pointer hover:border-accent/50 transition-colors' : ''} space-y-2 ${className}`}
      {...props}
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center space-x-1.5 text-[var(--text-muted)] min-w-0">
          {icon && <span className="shrink-0">{icon}</span>}
          <span className="truncate font-medium">{label}</span>
        </span>
        <span className={`font-mono font-bold shrink-0 ${toneValueColors[effectiveTone]}`}>
          {value}
        </span>
      </div>

      {progress !== undefined && (
        <ProgressBar value={progress} variant={progressVariant} size="sm" />
      )}

      {subtitle && (
        <div className="text-[11px] text-[var(--text-muted)] truncate">{subtitle}</div>
      )}

      {(metaLeft !== undefined || metaRight !== undefined) && (
        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] font-mono pt-0.5">
          <span className="truncate">{metaLeft}</span>
          <span className="text-[var(--text-secondary)] font-medium shrink-0">{metaRight}</span>
        </div>
      )}

      {footer && <div className="pt-1 border-t border-base-border/50 text-[11px]">{footer}</div>}
      {children}
    </div>
  );
};

export interface StatGridProps {
  cols?: 1 | 2 | 3 | 4;
  className?: string;
  children: React.ReactNode;
}

const gridColsClasses: Record<1 | 2 | 3 | 4, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-2 lg:grid-cols-4',
};

export const StatGrid: React.FC<StatGridProps> = ({ cols = 2, className = '', children }) => (
  <div className={`grid ${gridColsClasses[cols]} gap-2.5 ${className}`}>{children}</div>
);

StatCard.displayName = 'StatCard';
StatGrid.displayName = 'StatGrid';
