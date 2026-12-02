import React, { useCallback, useEffect, useRef } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { Checkbox } from './Checkbox';
import { Toggle } from './Toggle';
import { ScrollArea } from './ScrollArea';
import { Modal, ModalSize, ModalHeight } from './Modal';
import { Badge, BadgeSize, BadgeVariant } from './Badge';
import { Button, ButtonSize, ButtonVariant } from './Button';
import { StatusDot, StatusDotType } from './StatusDot';
import { Table, TableColumn, TableSortState } from './DataTable';
import { List, ListItem, ListTone, ListVariant } from './List';

export interface VanillaCheckboxConfig {
  checked?: boolean;
  indeterminate?: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  description?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  className?: string;
  id?: string;
}

export interface VanillaCheckboxController {
  getChecked: () => boolean;
  setChecked: (checked: boolean) => void;
  setIndeterminate: (indeterminate: boolean) => void;
  setDisabled: (disabled: boolean) => void;
  destroy: () => void;
}

export function mountCheckbox(
  container: HTMLElement,
  config: VanillaCheckboxConfig
): VanillaCheckboxController {
  let root: Root | null = createRoot(container);
  let checked = Boolean(config.checked);
  let indeterminate = Boolean(config.indeterminate);
  let disabled = Boolean(config.disabled);

  function render() {
    if (!root) return;
    root.render(
      <Checkbox
        id={config.id}
        checked={checked}
        indeterminate={indeterminate}
        label={config.label}
        description={config.description}
        size={config.size || 'sm'}
        disabled={disabled}
        className={config.className}
        onChange={(next) => {
          checked = next;
          indeterminate = false;
          render();
          config.onChange?.(next);
        }}
      />
    );
  }

  render();

  return {
    getChecked: () => checked,
    setChecked: (val: boolean) => {
      checked = Boolean(val);
      render();
    },
    setIndeterminate: (val: boolean) => {
      indeterminate = Boolean(val);
      render();
    },
    setDisabled: (val: boolean) => {
      disabled = Boolean(val);
      render();
    },
    destroy: () => {
      if (root) {
        root.unmount();
        root = null;
      }
    },
  };
}

export interface VanillaToggleConfig {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  description?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  className?: string;
}

export interface VanillaToggleController {
  getChecked: () => boolean;
  setChecked: (checked: boolean) => void;
  setDisabled: (disabled: boolean) => void;
  destroy: () => void;
}

export function mountToggle(
  container: HTMLElement,
  config: VanillaToggleConfig
): VanillaToggleController {
  let root: Root | null = createRoot(container);
  let checked = Boolean(config.checked);
  let disabled = Boolean(config.disabled);

  function render() {
    if (!root) return;
    root.render(
      <Toggle
        checked={checked}
        label={config.label}
        description={config.description}
        size={config.size || 'sm'}
        disabled={disabled}
        className={config.className}
        onChange={(next) => {
          checked = next;
          render();
          config.onChange?.(next);
        }}
      />
    );
  }

  render();

  return {
    getChecked: () => checked,
    setChecked: (val: boolean) => {
      checked = Boolean(val);
      render();
    },
    setDisabled: (val: boolean) => {
      disabled = Boolean(val);
      render();
    },
    destroy: () => {
      if (root) {
        root.unmount();
        root = null;
      }
    },
  };
}

export interface VanillaScrollAreaConfig {
  orientation?: 'vertical' | 'horizontal' | 'both';
  maxHeight?: string | number;
  minHeight?: string | number;
  height?: string | number;
  horizontalWheel?: boolean;
  fillHeight?: boolean;
  className?: string;
  contentClassName?: string;
}

export interface VanillaScrollAreaController {
  contentEl: HTMLElement;
  destroy: () => void;
}

const SlotHost: React.FC<{ slot: HTMLElement; className?: string }> = ({ slot, className }) => {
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

export function mountScrollArea(
  container: HTMLElement,
  config: VanillaScrollAreaConfig = {}
): VanillaScrollAreaController {
  let root: Root | null = createRoot(container);
  const contentEl = document.createElement('div');
  const shouldFill = Boolean(config.fillHeight) || Boolean(config.contentClassName?.includes('h-full'));
  contentEl.className = config.contentClassName || (shouldFill ? 'h-full min-w-0' : 'min-w-0');
  const wrapperClass = shouldFill ? 'h-full min-h-full' : 'min-h-full';

  root.render(
    <ScrollArea
      orientation={config.orientation || 'vertical'}
      maxHeight={config.maxHeight}
      minHeight={config.minHeight}
      height={config.height}
      horizontalWheel={config.horizontalWheel}
      className={config.className || 'h-full'}
      contentClassName={wrapperClass}
    >
      <SlotHost slot={contentEl} className={shouldFill ? 'h-full' : undefined} />
    </ScrollArea>
  );

  return {
    contentEl,
    destroy: () => {
      if (root) {
        root.unmount();
        root = null;
      }
    },
  };
}

export interface VanillaModalConfig {
  id?: string;
  title?: string;
  subtitle?: string;
  badgeText?: string;
  size?: ModalSize;
  height?: ModalHeight;
  allowMaximize?: boolean;
  defaultMaximized?: boolean;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  scrollable?: boolean;
  orientation?: 'vertical' | 'horizontal' | 'both';
  bodyClassName?: string;
  footerJustify?: 'between' | 'end' | 'start';
  showFooter?: boolean;
  onClose?: () => void;
}

export interface VanillaModalController {
  bodyEl: HTMLElement;
  subHeaderEl: HTMLElement;
  headerActionsEl: HTMLElement;
  footerEl: HTMLElement;
  setTitle: (title: string) => void;
  setSubtitle: (subtitle?: string) => void;
  setShowFooter: (show: boolean) => void;
  close: () => void;
  destroy: () => void;
}

export function mountModal(config: VanillaModalConfig): VanillaModalController {
  if (config.id) {
    document.getElementById(config.id)?.remove();
  }

  const host = document.createElement('div');
  if (config.id) host.id = config.id;
  document.body.appendChild(host);

  let root: Root | null = createRoot(host);
  let title = config.title || '';
  let subtitle = config.subtitle;
  let showFooter = Boolean(config.showFooter);
  let closed = false;

  const headerActionsEl = document.createElement('div');
  headerActionsEl.className = 'flex items-center gap-2';

  const subHeaderEl = document.createElement('div');
  subHeaderEl.className = 'shrink-0';

  const bodyEl = document.createElement('div');
  bodyEl.className = config.bodyClassName || 'p-4 sm:p-5 text-xs';

  const footerEl = document.createElement('div');
  footerEl.className = 'w-full flex items-center justify-between gap-3';

  const destroy = () => {
    if (closed) return;
    closed = true;
    if (root) {
      const r = root;
      root = null;
      setTimeout(() => r.unmount(), 0);
    }
    host.remove();
  };

  const handleClose = () => {
    if (closed) return;
    destroy();
    config.onClose?.();
  };

  function render() {
    if (!root || closed) return;
    root.render(
      <Modal
        isOpen={true}
        onClose={handleClose}
        size={config.size || 'lg'}
        height={config.height || 'auto'}
        allowMaximize={config.allowMaximize}
        defaultMaximized={config.defaultMaximized}
        closeOnBackdrop={config.closeOnBackdrop ?? true}
        closeOnEscape={config.closeOnEscape ?? true}
      >
        <Modal.Header
          title={title}
          subtitle={subtitle}
          badge={
            config.badgeText ? (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent/15 text-accent border border-accent/30">
                {config.badgeText}
              </span>
            ) : undefined
          }
          actions={<SlotHost slot={headerActionsEl} />}
        />
        <SlotHost slot={subHeaderEl} className="shrink-0" />
        <Modal.Body
          scrollable={config.scrollable ?? true}
          orientation={config.orientation || 'vertical'}
        >
          <SlotHost slot={bodyEl} />
        </Modal.Body>
        {showFooter && (
          <Modal.Footer justify={config.footerJustify || 'between'}>
            <SlotHost slot={footerEl} className="w-full" />
          </Modal.Footer>
        )}
      </Modal>
    );
  }

  render();

  return {
    bodyEl,
    subHeaderEl,
    headerActionsEl,
    footerEl,
    setTitle: (nextTitle: string) => {
      title = nextTitle;
      render();
    },
    setSubtitle: (nextSubtitle?: string) => {
      subtitle = nextSubtitle;
      render();
    },
    setShowFooter: (nextShow: boolean) => {
      showFooter = Boolean(nextShow);
      render();
    },
    close: handleClose,
    destroy,
  };
}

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

const HtmlFragment: React.FC<{ html: string; block?: boolean; className?: string }> = ({
  html,
  block = false,
  className,
}) => {
  if (block) {
    return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
};

function renderVanillaActionButtons(actions: VanillaActionButton[]) {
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

function renderVanillaValue(val: VanillaCellValue, fallback: React.ReactNode = '—'): React.ReactNode {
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

const EffectWrapper: React.FC<{ onRendered?: (el: HTMLElement) => void; depsKey: number; children: React.ReactNode }> = ({
  onRendered,
  depsKey,
  children,
}) => {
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

export interface VanillaTableColumn<T = any> {
  key: string;
  label: string;
  labelHtml?: string;
  align?: 'left' | 'center' | 'right';
  width?: string | number;
  hideBelow?: 'sm' | 'md' | 'lg';
  sortable?: boolean;
  sortValue?: (row: T) => string | number | null | undefined;
  headerClassName?: string;
  cellClassName?: string;
  render?: (row: T, index: number) => VanillaCellValue;
}

export interface VanillaTableConfig<T = any> {
  columns: VanillaTableColumn<T>[];
  data: T[];
  rowKey?: string | ((row: T, index: number) => string | number);
  loading?: boolean;
  loadingText?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  stickyHeader?: boolean;
  dense?: boolean;
  striped?: boolean;
  bordered?: boolean;
  maxHeight?: string | number;
  minHeight?: string | number;
  height?: string | number;
  fillHeight?: boolean;
  orientation?: 'vertical' | 'horizontal' | 'both';
  horizontalWheel?: boolean;
  selectable?: boolean;
  selectedKeys?: Array<string | number>;
  onSelectionChange?: (keys: Array<string | number>) => void;
  isRowSelectable?: (row: T, index: number) => boolean;
  defaultSort?: TableSortState | null;
  onSortChange?: (sort: TableSortState | null) => void;
  activeRowKey?: string | number | null;
  highlightRow?: (row: T, index: number) => boolean;
  rowClassName?: string | ((row: T, index: number) => string);
  onRowClick?: (row: T, index: number) => void;
  onRowDoubleClick?: (row: T, index: number) => void;
  afterRender?: (rootEl: HTMLElement) => void;
  className?: string;
}

export interface VanillaTableController<T = any> {
  update: (partial: Partial<VanillaTableConfig<T>>) => void;
  setRows: (data: T[]) => void;
  setLoading: (loading: boolean) => void;
  getSelectedKeys: () => Array<string | number>;
  setSelectedKeys: (keys: Array<string | number>) => void;
  getElement: () => HTMLElement;
  destroy: () => void;
}

export function mountTable<T = any>(
  container: HTMLElement,
  initialConfig: VanillaTableConfig<T>
): VanillaTableController<T> {
  let root: Root | null = createRoot(container);
  let cfg: VanillaTableConfig<T> = { ...initialConfig };
  let selectedKeys = new Set<string | number>(initialConfig.selectedKeys || []);
  let renderSeq = 0;

  function render() {
    if (!root) return;
    renderSeq += 1;
    const cols: TableColumn<T>[] = (cfg.columns || []).map((col) => ({
      key: col.key,
      label: col.labelHtml ? <HtmlFragment html={col.labelHtml} /> : col.label,
      align: col.align,
      width: col.width,
      hideBelow: col.hideBelow,
      sortable: col.sortable,
      sortValue: col.sortValue,
      headerClassName: col.headerClassName,
      cellClassName: col.cellClassName,
      render: (row, index) => {
        const raw = col.render ? col.render(row, index) : (row as Record<string, any>)?.[col.key];
        return renderVanillaValue(raw);
      },
    }));

    root.render(
      <EffectWrapper depsKey={renderSeq} onRendered={cfg.afterRender}>
        <Table<T>
          columns={cols}
          data={cfg.data || []}
          rowKey={cfg.rowKey as any}
          loading={cfg.loading}
          loadingText={cfg.loadingText}
          emptyTitle={cfg.emptyTitle}
          emptyDescription={cfg.emptyDescription}
          stickyHeader={cfg.stickyHeader}
          dense={cfg.dense}
          striped={cfg.striped}
          bordered={cfg.bordered}
          maxHeight={cfg.maxHeight}
          minHeight={cfg.minHeight}
          height={cfg.height}
          fillHeight={cfg.fillHeight}
          orientation={cfg.orientation}
          horizontalWheel={cfg.horizontalWheel}
          selectable={cfg.selectable}
          selectedKeys={selectedKeys}
          onSelectionChange={(nextSet) => {
            selectedKeys = nextSet;
            render();
            cfg.onSelectionChange?.(Array.from(nextSet));
          }}
          isRowSelectable={cfg.isRowSelectable}
          defaultSort={cfg.defaultSort}
          onSortChange={cfg.onSortChange}
          activeRowKey={cfg.activeRowKey}
          highlightRow={cfg.highlightRow}
          rowClassName={cfg.rowClassName}
          onRowClick={cfg.onRowClick ? (row, idx) => cfg.onRowClick?.(row, idx) : undefined}
          onRowDoubleClick={cfg.onRowDoubleClick ? (row, idx) => cfg.onRowDoubleClick?.(row, idx) : undefined}
          className={cfg.className}
        />
      </EffectWrapper>
    );
  }

  render();

  return {
    update: (partial) => {
      cfg = { ...cfg, ...partial };
      if (partial.selectedKeys) {
        selectedKeys = new Set(partial.selectedKeys);
      }
      render();
    },
    setRows: (data) => {
      cfg = { ...cfg, data };
      render();
    },
    setLoading: (loading) => {
      cfg = { ...cfg, loading };
      render();
    },
    getSelectedKeys: () => Array.from(selectedKeys),
    setSelectedKeys: (keys) => {
      selectedKeys = new Set(keys);
      render();
    },
    getElement: () => container,
    destroy: () => {
      if (root) {
        root.unmount();
        root = null;
      }
    },
  };
}

export interface VanillaListItem {
  id?: string | number;
  leading?: VanillaCellValue;
  title?: string;
  titleHtml?: string;
  subtitle?: string;
  subtitleHtml?: string;
  meta?: string;
  metaHtml?: string;
  badges?: VanillaBadgeSpec[];
  actions?: Array<Omit<VanillaActionButton, 'onClick'> & { onClick?: (item: VanillaListItem) => void }>;
  footer?: string | HTMLElement | { html: string };
  tone?: ListTone;
  active?: boolean;
  interactive?: boolean;
  disabled?: boolean;
  className?: string;
  onClick?: (item: VanillaListItem) => void;
}

export interface VanillaListConfig {
  items: VanillaListItem[];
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
  emptyTitle?: string;
  emptyDescription?: string;
  afterRender?: (rootEl: HTMLElement) => void;
  className?: string;
}

export interface VanillaListController {
  update: (partial: Partial<VanillaListConfig>) => void;
  setItems: (items: VanillaListItem[]) => void;
  setLoading: (loading: boolean) => void;
  getElement: () => HTMLElement;
  destroy: () => void;
}

export function mountList(
  container: HTMLElement,
  initialConfig: VanillaListConfig
): VanillaListController {
  let root: Root | null = createRoot(container);
  let cfg: VanillaListConfig = { ...initialConfig };
  let renderSeq = 0;

  function render() {
    if (!root) return;
    renderSeq += 1;
    const items = cfg.items || [];

    root.render(
      <EffectWrapper depsKey={renderSeq} onRendered={cfg.afterRender}>
        <List
          variant={cfg.variant || 'cards'}
          dense={cfg.dense}
          bordered={cfg.bordered}
          scrollable={cfg.scrollable}
          maxHeight={cfg.maxHeight}
          minHeight={cfg.minHeight}
          height={cfg.height}
          fillHeight={cfg.fillHeight}
          orientation={cfg.orientation}
          horizontalWheel={cfg.horizontalWheel}
          loading={cfg.loading}
          loadingText={cfg.loadingText}
          isEmpty={items.length === 0}
          emptyTitle={cfg.emptyTitle}
          emptyDescription={cfg.emptyDescription}
          className={cfg.className}
        >
          {items.map((item, idx) => (
            <ListItem
              key={String(item.id ?? idx)}
              leading={item.leading !== undefined ? renderVanillaValue(item.leading, null) : undefined}
              title={item.titleHtml ? <HtmlFragment html={item.titleHtml} /> : item.title || ''}
              subtitle={
                item.subtitleHtml ? <HtmlFragment html={item.subtitleHtml} block /> : item.subtitle
              }
              meta={item.metaHtml ? <HtmlFragment html={item.metaHtml} block /> : item.meta}
              badges={
                item.badges && item.badges.length > 0 ? (
                  <>
                    {item.badges.map((b, bIdx) => (
                      <Badge key={bIdx} variant={b.variant || 'neutral'} size={b.size || 'sm'} className={b.className}>
                        {b.text}
                      </Badge>
                    ))}
                  </>
                ) : undefined
              }
              actions={
                item.actions && item.actions.length > 0
                  ? renderVanillaActionButtons(
                      item.actions.map((act) => ({
                        ...act,
                        onClick: () => act.onClick?.(item),
                      }))
                    )
                  : undefined
              }
              footer={item.footer !== undefined ? renderVanillaValue(item.footer, null) : undefined}
              tone={item.tone}
              active={item.active}
              interactive={item.interactive}
              disabled={item.disabled}
              className={item.className}
              onClick={item.onClick ? () => item.onClick?.(item) : undefined}
            />
          ))}
        </List>
      </EffectWrapper>
    );
  }

  render();

  return {
    update: (partial) => {
      cfg = { ...cfg, ...partial };
      render();
    },
    setItems: (items) => {
      cfg = { ...cfg, items };
      render();
    },
    setLoading: (loading) => {
      cfg = { ...cfg, loading };
      render();
    },
    getElement: () => container,
    destroy: () => {
      if (root) {
        root.unmount();
        root = null;
      }
    },
  };
}
