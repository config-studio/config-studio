import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';

export type CollapsibleVariant = 'card' | 'subtle' | 'ghost';

export interface CollapsibleProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  rightSlot?: React.ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  variant?: CollapsibleVariant;
  dense?: boolean;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

const variantContainerClasses: Record<CollapsibleVariant, string> = {
  card: 'rounded-xl border border-base-border bg-base-surface overflow-hidden',
  subtle: 'rounded-xl border border-base-border/70 bg-black/5 dark:bg-black/20 overflow-hidden',
  ghost: 'border-t border-base-border/70',
};

/**
 * Controlled or uncontrolled disclosure section replacing ad-hoc <details> or
 * manual showDetails toggles across Core and plugins.
 */
export const Collapsible: React.FC<CollapsibleProps> = ({
  title,
  subtitle,
  icon,
  badge,
  rightSlot,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  variant = 'card',
  dense = false,
  className = '',
  bodyClassName = '',
  children,
}) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;

  const toggle = () => {
    const next = !isOpen;
    if (controlledOpen === undefined) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
  };

  return (
    <div className={`${variantContainerClasses[variant]} ${className}`}>
      <div
        role="button"
        tabIndex={0}
        aria-expanded={isOpen}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggle();
          }
        }}
        className={`w-full flex items-center justify-between gap-2 select-none cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/5 ${
          variant === 'ghost'
            ? 'py-2 px-1'
            : dense
            ? 'px-3 py-2'
            : 'px-3.5 py-2.5'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <ChevronRight
            size={14}
            className={`shrink-0 text-[var(--text-muted)] transition-transform duration-150 ${
              isOpen ? 'rotate-90 text-accent' : ''
            }`}
          />
          {icon && <span className="shrink-0 text-[var(--text-secondary)]">{icon}</span>}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                {title}
              </span>
              {badge}
            </div>
            {subtitle && (
              <div className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                {subtitle}
              </div>
            )}
          </div>
        </div>

        {rightSlot && (
          <div
            className="shrink-0 flex items-center gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            {rightSlot}
          </div>
        )}
      </div>

      {isOpen && (
        <div
          className={`${
            variant === 'ghost'
              ? 'pb-2 pt-1'
              : `${dense ? 'p-3' : 'p-3.5'} border-t border-base-border/60`
          } ${bodyClassName}`}
        >
          {children}
        </div>
      )}
    </div>
  );
};

Collapsible.displayName = 'Collapsible';
