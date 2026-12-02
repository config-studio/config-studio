import React, { createContext, useContext } from 'react';
import { Badge } from './Badge';
import { EmptyState } from './EmptyState';
import { ScrollArea } from './ScrollArea';

export type ListVariant = 'rows' | 'cards';
export type ListTone = 'default' | 'accent' | 'success' | 'warning' | 'error';

interface ListContextValue {
  variant: ListVariant;
  dense: boolean;
}

const ListContext = createContext<ListContextValue>({
  variant: 'cards',
  dense: false,
});

export interface ListProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: ListVariant;
  dense?: boolean;
  bordered?: boolean;
  scrollable?: boolean;
  maxHeight?: string | number;
  minHeight?: string | number;
  height?: string | number;
  fillHeight?: boolean;
  orientation?: 'vertical' | 'horizontal' | 'both';
  horizontalWheel?: boolean;
  loading?: boolean;
  loadingText?: string;
  isEmpty?: boolean;
  emptyIcon?: React.ReactNode;
  emptyTitle?: React.ReactNode;
  emptyDescription?: React.ReactNode;
  emptyAction?: React.ReactNode;
  scrollClassName?: string;
}

export const List: React.FC<ListProps> = ({
  children,
  variant = 'cards',
  dense = false,
  bordered = true,
  scrollable = false,
  maxHeight,
  minHeight,
  height,
  fillHeight = false,
  orientation = 'vertical',
  horizontalWheel,
  loading = false,
  loadingText = 'Загрузка...',
  isEmpty,
  emptyIcon,
  emptyTitle = 'Список пуст',
  emptyDescription,
  emptyAction,
  className = '',
  scrollClassName = '',
  ...props
}) => {
  const hasChildren = React.Children.count(children) > 0;
  const resolvedEmpty = isEmpty !== undefined ? isEmpty : !hasChildren;
  const needsScroll = Boolean(scrollable || maxHeight || height || minHeight || fillHeight);

  const listBody = loading ? (
    <EmptyState loading loadingText={loadingText} bordered={variant === 'cards'} />
  ) : resolvedEmpty ? (
    <EmptyState
      icon={emptyIcon}
      title={emptyTitle}
      description={emptyDescription}
      action={emptyAction}
      bordered={variant === 'cards'}
    />
  ) : (
    <div
      className={
        variant === 'rows'
          ? `${
              bordered ? 'rounded-xl border border-base-border bg-base overflow-hidden' : ''
            } divide-y divide-base-border/50 ${className}`
          : `flex flex-col ${dense ? 'gap-1.5' : 'gap-2'} ${className}`
      }
      {...props}
    >
      {children}
    </div>
  );

  const content = (
    <ListContext.Provider value={{ variant, dense }}>
      {needsScroll ? (
        <ScrollArea
          orientation={orientation}
          maxHeight={maxHeight}
          minHeight={minHeight}
          height={height}
          horizontalWheel={horizontalWheel}
          className={`${fillHeight ? 'h-full flex-1 min-h-0' : ''} ${scrollClassName}`}
          contentClassName={fillHeight ? 'h-full min-h-full' : 'min-h-full'}
        >
          {listBody}
        </ScrollArea>
      ) : (
        listBody
      )}
    </ListContext.Provider>
  );

  return content;
};

export interface ListItemProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  leading?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;
  badges?: React.ReactNode;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  variant?: ListVariant;
  tone?: ListTone;
  active?: boolean;
  interactive?: boolean;
  disabled?: boolean;
  dense?: boolean;
}

const cardToneStyles: Record<ListTone, string> = {
  default: 'bg-base-surface border-base-border',
  accent: 'bg-accent/5 border-accent/40',
  success: 'bg-emerald-500/5 border-emerald-500/30',
  warning: 'bg-amber-500/5 border-amber-500/30',
  error: 'bg-rose-500/5 border-rose-500/30',
};

const rowToneStyles: Record<ListTone, string> = {
  default: 'bg-transparent',
  accent: 'bg-accent/5',
  success: 'bg-emerald-500/5',
  warning: 'bg-amber-500/5',
  error: 'bg-rose-500/5',
};

export const ListItem: React.FC<ListItemProps> = ({
  leading,
  title,
  subtitle,
  meta,
  badges,
  actions,
  footer,
  variant: variantOverride,
  tone = 'default',
  active = false,
  interactive = false,
  disabled = false,
  dense: denseOverride,
  className = '',
  onClick,
  ...props
}) => {
  const ctx = useContext(ListContext);
  const variant = variantOverride || ctx.variant;
  const dense = denseOverride !== undefined ? denseOverride : ctx.dense;
  const isClickable = Boolean((interactive || onClick) && !disabled);

  const effectiveTone: ListTone = active && tone === 'default' ? 'accent' : tone;
  const paddingCls =
    variant === 'cards'
      ? dense
        ? 'p-2.5'
        : 'p-3'
      : dense
      ? 'px-3 py-2'
      : 'px-3.5 py-2.5';

  const containerCls =
    variant === 'cards'
      ? `rounded-xl border transition-colors ${cardToneStyles[effectiveTone]} ${
          isClickable ? 'cursor-pointer hover:border-gray-400 dark:hover:border-gray-500 hover:bg-base-surface-hover/50' : ''
        }`
      : `transition-colors ${rowToneStyles[effectiveTone]} ${
          isClickable ? 'cursor-pointer hover:bg-base-surface-hover/60' : ''
        }`;

  return (
    <div
      onClick={disabled ? undefined : onClick}
      className={`${paddingCls} ${containerCls} ${
        disabled ? 'opacity-50 pointer-events-none' : ''
      } ${className}`}
      {...props}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          {leading && <div className="shrink-0 mt-0.5">{leading}</div>}
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center flex-wrap gap-1.5 min-w-0">
              <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                {title}
              </div>
              {badges && <div className="inline-flex items-center flex-wrap gap-1 shrink-0">{badges}</div>}
            </div>
            {subtitle && (
              <div className="text-[11px] text-[var(--text-muted)] leading-snug break-words">
                {subtitle}
              </div>
            )}
            {meta && (
              <div className="text-[11px] text-[var(--text-secondary)] pt-0.5">
                {meta}
              </div>
            )}
          </div>
        </div>
        {actions && (
          <div
            className="shrink-0 flex items-center gap-1.5"
            onClick={(e) => {
              if (onClick) e.stopPropagation();
            }}
          >
            {actions}
          </div>
        )}
      </div>
      {footer && <div className="mt-2 pt-2 border-t border-base-border/50">{footer}</div>}
    </div>
  );
};

export interface ListSectionProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  icon?: React.ReactNode;
  title: React.ReactNode;
  count?: number;
  actions?: React.ReactNode;
}

export const ListSection: React.FC<ListSectionProps> = ({
  icon,
  title,
  count,
  actions,
  children,
  className = '',
  ...props
}) => {
  return (
    <div className={`space-y-2 ${className}`} {...props}>
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
          {icon && <span className="shrink-0">{icon}</span>}
          <span>{title}</span>
          {count !== undefined && (
            <Badge variant="neutral" size="xs">
              {count}
            </Badge>
          )}
        </div>
        {actions && <div className="flex items-center gap-1.5 shrink-0">{actions}</div>}
      </div>
      {children}
    </div>
  );
};
