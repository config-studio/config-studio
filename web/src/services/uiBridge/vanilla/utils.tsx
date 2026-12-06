import React, { useCallback, useEffect, useRef } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { Badge, BadgeSize, BadgeVariant } from '@config-studio/ui';
import { Button, ButtonSize, ButtonVariant } from '@config-studio/ui';
import { PillTabItem } from '@config-studio/ui';
import { StatusDot, StatusDotType } from '@config-studio/ui';

export interface VanillaActionButton {
  id?: string;
  label?: string;
  html?: string;
  title?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  className?: string;
  onClick?: () => void;
}

export interface VanillaBadgeSpec {
  text: string;
  variant?: BadgeVariant;
  size?: BadgeSize;
  className?: string;
}

export interface VanillaRichCell {
  text?: string;
  html?: string;
  badge?: VanillaBadgeSpec;
  statusDot?: { status: StatusDotType; title?: string; pulse?: boolean; size?: 'xs' | 'sm' | 'md' };
  actions?: VanillaActionButton[];
}

export type VanillaCellValue = string | number | boolean | null | undefined | HTMLElement | VanillaRichCell;

export interface VanillaPillTabItem {
  id: string;
  label: string;
  iconHtml?: string;
  badge?: string | number;
  badgeColor?: 'accent' | 'red' | 'amber' | 'emerald' | 'gray';
  statusDot?: StatusDotType;
  disabled?: boolean;
}

/** Wraps React 18 createRoot lifecycle for synchronous vanilla DOM controllers. */
export function createMountRoot(container: HTMLElement) {
  let root: Root | null = createRoot(container);
  return {
    render(node: React.ReactNode) {
      root?.render(node);
    },
    destroy() {
      if (root) {
        root.unmount();
        root = null;
      }
    },
  };
}

export const SlotHost: React.FC<{ slot: HTMLElement; className?: string }> = ({ slot, className }) => {
  const attach = useCallback(
    (node: HTMLDivElement | null) => {
      if (node && !node.contains(slot)) {
        node.appendChild(slot);
      }
    },
    [slot]
  );
  return <div ref={attach} className={className} />;
};

export const HtmlFragment: React.FC<{ html: string; block?: boolean; className?: string }> = ({
  html,
  block = false,
  className,
}) => {
  if (block) {
    return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
};

export const EffectWrapper: React.FC<{
  onRendered?: (el: HTMLElement) => void;
  depsKey: number;
  children: React.ReactNode;
}> = ({ onRendered, depsKey, children }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (ref.current && onRendered) {
      onRendered(ref.current);
    }
  }, [depsKey, onRendered]);
  return (
    <div ref={ref} className="w-full h-full min-h-0 flex flex-col">
      {children}
    </div>
  );
};

export function renderVanillaActionButtons(actions: VanillaActionButton[]) {
  return (
    <div className="inline-flex items-center flex-wrap gap-1">
      {actions.map((act, idx) => (
        <Button
          key={act.id || idx}
          variant={act.variant || 'secondary'}
          size={act.size || 'xs'}
          disabled={act.disabled}
          title={act.title}
          className={act.className}
          onClick={(e) => {
            e.stopPropagation();
            act.onClick?.();
          }}
        >
          {act.html ? <HtmlFragment html={act.html} /> : act.label || ''}
        </Button>
      ))}
    </div>
  );
}

export function renderVanillaValue(val: VanillaCellValue, fallback: React.ReactNode = '—'): React.ReactNode {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return <span>{String(val)}</span>;
  }
  if (val instanceof HTMLElement) {
    return <SlotHost slot={val} className="inline-flex items-center" />;
  }
  if (val.actions && val.actions.length > 0) {
    return renderVanillaActionButtons(val.actions);
  }
  if (val.badge) {
    return (
      <Badge variant={val.badge.variant || 'neutral'} size={val.badge.size || 'sm'} className={val.badge.className}>
        {val.badge.text}
      </Badge>
    );
  }
  if (val.statusDot) {
    return (
      <StatusDot
        status={val.statusDot.status}
        title={val.statusDot.title}
        pulse={val.statusDot.pulse}
        size={val.statusDot.size || 'sm'}
      />
    );
  }
  if (val.html !== undefined) {
    return <HtmlFragment html={val.html} />;
  }
  if (val.text !== undefined) {
    return <span>{val.text}</span>;
  }
  return fallback;
}

export function mapVanillaTabItems(items: VanillaPillTabItem[]): PillTabItem[] {
  return items.map((item) => ({
    id: item.id,
    label: item.label,
    icon: item.iconHtml ? <HtmlFragment html={item.iconHtml} /> : undefined,
    badge: item.badge,
    badgeColor: item.badgeColor,
    statusDot: item.statusDot,
    disabled: item.disabled,
  }));
}
