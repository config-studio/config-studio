import React from 'react';
import { Badge } from '@config-studio/ui';
import { Callout, CalloutVariant } from '@config-studio/ui';
import { CodeBlock, CodeBlockVariant } from '@config-studio/ui';
import { Collapsible, CollapsibleVariant } from '@config-studio/ui';
import { EmptyState } from '@config-studio/ui';
import { FilterBar } from '@config-studio/ui';
import { PillTabs } from '@config-studio/ui';
import { ProgressBar, ProgressBarSize, ProgressBarVariant } from '@config-studio/ui';
import { StatCard, StatCardTone } from '@config-studio/ui';
import { StatusBadge, StatusBadgeVariant } from '@config-studio/ui';
import { StatusDot, StatusDotType } from '@config-studio/ui';
import {
  createMountRoot,
  HtmlFragment,
  mapVanillaTabItems,
  renderVanillaActionButtons,
  SlotHost,
  VanillaActionButton,
  VanillaPillTabItem,
} from './utils';

export interface VanillaStatusBadgeConfig {
  text: string;
  status?: StatusBadgeVariant;
  size?: 'xs' | 'sm' | 'md';
  dot?: boolean | StatusDotType;
  count?: number | string;
  iconHtml?: string;
  className?: string;
}

export interface VanillaStatusBadgeController {
  update: (partial: Partial<VanillaStatusBadgeConfig>) => void;
  setStatus: (status: StatusBadgeVariant, text?: string) => void;
  destroy: () => void;
}

export function mountStatusBadge(
  container: HTMLElement,
  config: VanillaStatusBadgeConfig
): VanillaStatusBadgeController {
  const host = createMountRoot(container);
  let cfg = { ...config };

  function render() {
    host.render(
      <StatusBadge
        status={cfg.status || 'neutral'}
        size={cfg.size || 'sm'}
        dot={cfg.dot}
        count={cfg.count}
        icon={cfg.iconHtml ? <HtmlFragment html={cfg.iconHtml} /> : undefined}
        className={cfg.className}
      >
        {cfg.text}
      </StatusBadge>
    );
  }

  render();

  return {
    update: (partial) => {
      cfg = { ...cfg, ...partial };
      render();
    },
    setStatus: (status, text) => {
      cfg = { ...cfg, status, ...(text !== undefined ? { text } : {}) };
      render();
    },
    destroy: host.destroy,
  };
}

export interface VanillaStatusDotConfig {
  status?: StatusDotType;
  size?: 'xs' | 'sm' | 'md';
  pulse?: boolean;
  ping?: boolean;
  title?: string;
  className?: string;
}

export interface VanillaStatusDotController {
  setStatus: (status: StatusDotType, title?: string) => void;
  update: (partial: Partial<VanillaStatusDotConfig>) => void;
  destroy: () => void;
}

export function mountStatusDot(
  container: HTMLElement,
  config: VanillaStatusDotConfig = {}
): VanillaStatusDotController {
  const host = createMountRoot(container);
  let cfg = { ...config };

  function render() {
    host.render(
      <StatusDot
        status={cfg.status || 'neutral'}
        size={cfg.size || 'sm'}
        pulse={cfg.pulse}
        ping={cfg.ping}
        title={cfg.title}
        className={cfg.className}
      />
    );
  }

  render();

  return {
    setStatus: (status, title) => {
      cfg = { ...cfg, status, ...(title !== undefined ? { title } : {}) };
      render();
    },
    update: (partial) => {
      cfg = { ...cfg, ...partial };
      render();
    },
    destroy: host.destroy,
  };
}

export interface VanillaPillTabsConfig {
  items: VanillaPillTabItem[];
  activeId: string;
  variant?: 'files' | 'filters' | 'dock' | 'segmented';
  size?: 'sm' | 'md';
  className?: string;
  onChange?: (id: string) => void;
}

export interface VanillaPillTabsController {
  setActiveId: (id: string) => void;
  setItems: (items: VanillaPillTabItem[]) => void;
  destroy: () => void;
}

export function mountPillTabs(
  container: HTMLElement,
  config: VanillaPillTabsConfig
): VanillaPillTabsController {
  const host = createMountRoot(container);
  let items = config.items || [];
  let activeId = config.activeId;

  function render() {
    host.render(
      <PillTabs
        items={mapVanillaTabItems(items)}
        activeId={activeId}
        variant={config.variant || 'filters'}
        size={config.size || 'sm'}
        className={config.className}
        onChange={(nextId) => {
          activeId = nextId;
          render();
          config.onChange?.(nextId);
        }}
      />
    );
  }

  render();

  return {
    setActiveId: (id) => {
      activeId = id;
      render();
    },
    setItems: (nextItems) => {
      items = nextItems;
      render();
    },
    destroy: host.destroy,
  };
}

export interface VanillaCalloutConfig {
  variant?: CalloutVariant;
  title?: string;
  message?: string;
  html?: string;
  actions?: VanillaActionButton[];
  closable?: boolean;
  onClose?: () => void;
  className?: string;
}

export interface VanillaCalloutController {
  update: (partial: Partial<VanillaCalloutConfig>) => void;
  destroy: () => void;
}

export function mountCallout(
  container: HTMLElement,
  config: VanillaCalloutConfig
): VanillaCalloutController {
  const host = createMountRoot(container);
  let cfg = { ...config };

  function render() {
    host.render(
      <Callout
        variant={cfg.variant || 'info'}
        title={cfg.title}
        action={cfg.actions && cfg.actions.length > 0 ? renderVanillaActionButtons(cfg.actions) : undefined}
        onClose={cfg.closable ? () => cfg.onClose?.() : undefined}
        className={cfg.className}
      >
        {cfg.html ? <HtmlFragment html={cfg.html} block /> : cfg.message}
      </Callout>
    );
  }

  render();

  return {
    update: (partial) => {
      cfg = { ...cfg, ...partial };
      render();
    },
    destroy: host.destroy,
  };
}

export interface VanillaEmptyStateConfig {
  title?: string;
  description?: string;
  iconHtml?: string;
  loading?: boolean;
  loadingText?: string;
  bordered?: boolean;
  actions?: VanillaActionButton[];
  className?: string;
}

export interface VanillaEmptyStateController {
  update: (partial: Partial<VanillaEmptyStateConfig>) => void;
  setLoading: (loading: boolean) => void;
  destroy: () => void;
}

export function mountEmptyState(
  container: HTMLElement,
  config: VanillaEmptyStateConfig = {}
): VanillaEmptyStateController {
  const host = createMountRoot(container);
  let cfg = { ...config };

  function render() {
    host.render(
      <EmptyState
        icon={cfg.iconHtml ? <HtmlFragment html={cfg.iconHtml} /> : undefined}
        title={cfg.title}
        description={cfg.description}
        loading={cfg.loading}
        loadingText={cfg.loadingText}
        bordered={cfg.bordered}
        action={cfg.actions && cfg.actions.length > 0 ? renderVanillaActionButtons(cfg.actions) : undefined}
        className={cfg.className}
      />
    );
  }

  render();

  return {
    update: (partial) => {
      cfg = { ...cfg, ...partial };
      render();
    },
    setLoading: (loading) => {
      cfg = { ...cfg, loading };
      render();
    },
    destroy: host.destroy,
  };
}

export interface VanillaProgressBarConfig {
  value: number;
  max?: number;
  label?: string;
  valueLabel?: string;
  showValue?: boolean;
  variant?: ProgressBarVariant;
  size?: ProgressBarSize;
  warnThreshold?: number;
  criticalThreshold?: number;
  className?: string;
}

export interface VanillaProgressBarController {
  setValue: (value: number, valueLabel?: string) => void;
  update: (partial: Partial<VanillaProgressBarConfig>) => void;
  destroy: () => void;
}

export function mountProgressBar(
  container: HTMLElement,
  config: VanillaProgressBarConfig
): VanillaProgressBarController {
  const host = createMountRoot(container);
  let cfg = { ...config };

  function render() {
    host.render(
      <ProgressBar
        value={cfg.value}
        max={cfg.max}
        label={cfg.label}
        valueLabel={cfg.valueLabel}
        showValue={cfg.showValue}
        variant={cfg.variant}
        size={cfg.size}
        warnThreshold={cfg.warnThreshold}
        criticalThreshold={cfg.criticalThreshold}
        className={cfg.className}
      />
    );
  }

  render();

  return {
    setValue: (value, valueLabel) => {
      cfg = { ...cfg, value, ...(valueLabel !== undefined ? { valueLabel } : {}) };
      render();
    },
    update: (partial) => {
      cfg = { ...cfg, ...partial };
      render();
    },
    destroy: host.destroy,
  };
}

export interface VanillaStatCardConfig {
  label: string;
  value: string | number;
  iconHtml?: string;
  subtitle?: string;
  metaLeft?: string;
  metaRight?: string;
  tone?: StatCardTone;
  progress?: number;
  progressVariant?: ProgressBarVariant;
  dense?: boolean;
  interactive?: boolean;
  onClick?: () => void;
  className?: string;
}

export interface VanillaStatCardController {
  update: (partial: Partial<VanillaStatCardConfig>) => void;
  destroy: () => void;
}

export function mountStatCard(
  container: HTMLElement,
  config: VanillaStatCardConfig
): VanillaStatCardController {
  const host = createMountRoot(container);
  let cfg = { ...config };

  function render() {
    host.render(
      <StatCard
        label={cfg.label}
        value={cfg.value}
        icon={cfg.iconHtml ? <HtmlFragment html={cfg.iconHtml} /> : undefined}
        subtitle={cfg.subtitle}
        metaLeft={cfg.metaLeft}
        metaRight={cfg.metaRight}
        tone={cfg.tone}
        progress={cfg.progress}
        progressVariant={cfg.progressVariant}
        dense={cfg.dense}
        interactive={cfg.interactive}
        onClick={cfg.onClick}
        className={cfg.className}
      />
    );
  }

  render();

  return {
    update: (partial) => {
      cfg = { ...cfg, ...partial };
      render();
    },
    destroy: host.destroy,
  };
}

export interface VanillaFilterBarConfig {
  searchValue?: string;
  searchPlaceholder?: string;
  onSearchChange?: (value: string) => void;
  tabs?: VanillaPillTabItem[];
  activeTabId?: string;
  onTabChange?: (id: string) => void;
  countText?: string;
  actions?: VanillaActionButton[];
  className?: string;
}

export interface VanillaFilterBarController {
  setSearchValue: (value: string) => void;
  setActiveTabId: (id: string) => void;
  setCountText: (text: string) => void;
  update: (partial: Partial<VanillaFilterBarConfig>) => void;
  destroy: () => void;
}

export function mountFilterBar(
  container: HTMLElement,
  config: VanillaFilterBarConfig = {}
): VanillaFilterBarController {
  const host = createMountRoot(container);
  let cfg = { ...config };

  function render() {
    host.render(
      <FilterBar
        searchValue={cfg.searchValue ?? ''}
        onSearchChange={
          cfg.onSearchChange
            ? (next) => {
                cfg = { ...cfg, searchValue: next };
                render();
                cfg.onSearchChange?.(next);
              }
            : undefined
        }
        searchPlaceholder={cfg.searchPlaceholder}
        tabs={cfg.tabs ? mapVanillaTabItems(cfg.tabs) : undefined}
        activeTabId={cfg.activeTabId}
        onTabChange={
          cfg.onTabChange
            ? (nextId) => {
                cfg = { ...cfg, activeTabId: nextId };
                render();
                cfg.onTabChange?.(nextId);
              }
            : undefined
        }
        countText={cfg.countText}
        rightSlot={cfg.actions && cfg.actions.length > 0 ? renderVanillaActionButtons(cfg.actions) : undefined}
        className={cfg.className}
      />
    );
  }

  render();

  return {
    setSearchValue: (searchValue) => {
      cfg = { ...cfg, searchValue };
      render();
    },
    setActiveTabId: (activeTabId) => {
      cfg = { ...cfg, activeTabId };
      render();
    },
    setCountText: (countText) => {
      cfg = { ...cfg, countText };
      render();
    },
    update: (partial) => {
      cfg = { ...cfg, ...partial };
      render();
    },
    destroy: host.destroy,
  };
}

export interface VanillaCodeBlockConfig {
  code: string;
  title?: string;
  language?: string;
  copyable?: boolean;
  wrap?: boolean;
  maxHeight?: string | number;
  showLineNumbers?: boolean;
  highlightPrefix?: string;
  variant?: CodeBlockVariant;
  className?: string;
}

export interface VanillaCodeBlockController {
  setCode: (code: string) => void;
  update: (partial: Partial<VanillaCodeBlockConfig>) => void;
  destroy: () => void;
}

export function mountCodeBlock(
  container: HTMLElement,
  config: VanillaCodeBlockConfig
): VanillaCodeBlockController {
  const host = createMountRoot(container);
  let cfg = { ...config };

  function render() {
    host.render(
      <CodeBlock
        code={cfg.code}
        title={cfg.title}
        language={cfg.language}
        copyable={cfg.copyable}
        wrap={cfg.wrap}
        maxHeight={cfg.maxHeight}
        showLineNumbers={cfg.showLineNumbers}
        highlightPrefix={cfg.highlightPrefix}
        variant={cfg.variant}
        className={cfg.className}
      />
    );
  }

  render();

  return {
    setCode: (code) => {
      cfg = { ...cfg, code };
      render();
    },
    update: (partial) => {
      cfg = { ...cfg, ...partial };
      render();
    },
    destroy: host.destroy,
  };
}

export interface VanillaCollapsibleConfig {
  title: string;
  subtitle?: string;
  badgeText?: string;
  iconHtml?: string;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  variant?: CollapsibleVariant;
  dense?: boolean;
  className?: string;
  bodyClassName?: string;
}

export interface VanillaCollapsibleController {
  contentEl: HTMLElement;
  setOpen: (open: boolean) => void;
  isOpen: () => boolean;
  update: (partial: Partial<VanillaCollapsibleConfig>) => void;
  destroy: () => void;
}

export function mountCollapsible(
  container: HTMLElement,
  config: VanillaCollapsibleConfig
): VanillaCollapsibleController {
  const host = createMountRoot(container);
  let cfg = { ...config };
  let openState = config.open !== undefined ? config.open : Boolean(config.defaultOpen);
  const contentEl = document.createElement('div');
  contentEl.className = 'w-full min-w-0';

  function render() {
    host.render(
      <Collapsible
        title={cfg.title}
        subtitle={cfg.subtitle}
        icon={cfg.iconHtml ? <HtmlFragment html={cfg.iconHtml} /> : undefined}
        badge={
          cfg.badgeText ? (
            <Badge variant="neutral" size="xs">
              {cfg.badgeText}
            </Badge>
          ) : undefined
        }
        open={openState}
        onOpenChange={(next) => {
          openState = next;
          render();
          cfg.onOpenChange?.(next);
        }}
        variant={cfg.variant}
        dense={cfg.dense}
        className={cfg.className}
        bodyClassName={cfg.bodyClassName}
      >
        <SlotHost slot={contentEl} className="w-full min-w-0" />
      </Collapsible>
    );
  }

  render();

  return {
    contentEl,
    setOpen: (open) => {
      openState = Boolean(open);
      render();
    },
    isOpen: () => openState,
    update: (partial) => {
      cfg = { ...cfg, ...partial };
      if (partial.open !== undefined) openState = partial.open;
      render();
    },
    destroy: host.destroy,
  };
}
