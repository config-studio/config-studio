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
import { ConfirmModal } from './ConfirmModal';
import { PromptModal } from './PromptModal';
import { Input } from './Input';
import { Textarea } from './Textarea';
import { SearchInput } from './SearchInput';
import { CopyButton } from './CopyButton';
import { FormField } from './FormField';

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

export interface VanillaConfirmConfig {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'primary';
}

export function openConfirmDialog(config: VanillaConfirmConfig): Promise<boolean> {
  return new Promise((resolve) => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    let root: Root | null = createRoot(host);
    let settled = false;

    const cleanup = (result: boolean) => {
      if (settled) return;
      settled = true;
      if (root) {
        const r = root;
        root = null;
        setTimeout(() => {
          r.unmount();
          host.remove();
        }, 0);
      } else {
        host.remove();
      }
      resolve(result);
    };

    root.render(
      <ConfirmModal
        isOpen={true}
        title={config.title}
        message={config.message}
        confirmText={config.confirmText}
        cancelText={config.cancelText}
        variant={config.variant || 'danger'}
        onConfirm={() => cleanup(true)}
        onClose={() => cleanup(false)}
      />
    );
  });
}

export interface VanillaPromptConfig {
  title?: string;
  message?: string;
  label?: string;
  placeholder?: string;
  defaultValue?: string;
  multiline?: boolean;
  rows?: number;
  type?: 'text' | 'password' | 'email' | 'url' | 'number';
  required?: boolean;
  requiredMessage?: string;
  validate?: (value: string) => string | undefined | null | Promise<string | undefined | null>;
  confirmText?: string;
  cancelText?: string;
  variant?: 'primary' | 'danger' | 'warning';
  size?: ModalSize;
}

export function openPromptDialog(config: VanillaPromptConfig): Promise<string | null> {
  return new Promise((resolve) => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    let root: Root | null = createRoot(host);
    let settled = false;

    const cleanup = (result: string | null) => {
      if (settled) return;
      settled = true;
      if (root) {
        const r = root;
        root = null;
        setTimeout(() => {
          r.unmount();
          host.remove();
        }, 0);
      } else {
        host.remove();
      }
      resolve(result);
    };

    root.render(
      <PromptModal
        isOpen={true}
        title={config.title}
        message={config.message}
        label={config.label}
        placeholder={config.placeholder}
        defaultValue={config.defaultValue}
        multiline={config.multiline}
        rows={config.rows}
        type={config.type}
        required={config.required}
        requiredMessage={config.requiredMessage}
        validate={config.validate}
        confirmText={config.confirmText}
        cancelText={config.cancelText}
        variant={config.variant}
        size={config.size}
        onConfirm={(val) => cleanup(val)}
        onClose={() => cleanup(null)}
      />
    );
  });
}

export interface VanillaInputConfig {
  id?: string;
  value?: string;
  label?: string;
  description?: string;
  error?: string;
  placeholder?: string;
  type?: 'text' | 'password' | 'email' | 'url' | 'number' | 'search';
  peekable?: boolean;
  copyable?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
  onChange?: (value: string) => void;
  onEnter?: (value: string) => void;
}

export interface VanillaInputController {
  getValue: () => string;
  setValue: (value: string) => void;
  setError: (error?: string) => void;
  setDisabled: (disabled: boolean) => void;
  focus: () => void;
  destroy: () => void;
}

export function mountInput(container: HTMLElement, config: VanillaInputConfig = {}): VanillaInputController {
  let root: Root | null = createRoot(container);
  let value = config.value ?? '';
  let error = config.error;
  let disabled = Boolean(config.disabled);
  const inputRef = { current: null as HTMLInputElement | null };

  function render() {
    if (!root) return;
    root.render(
      <Input
        ref={(el) => {
          inputRef.current = el;
        }}
        id={config.id}
        type={config.type || 'text'}
        label={config.label}
        description={config.description}
        error={error}
        placeholder={config.placeholder}
        peekable={config.peekable}
        copyable={config.copyable}
        disabled={disabled}
        readOnly={config.readOnly}
        className={config.className}
        value={value}
        onChange={(e) => {
          value = e.target.value;
          render();
          config.onChange?.(value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            config.onEnter?.(value);
          }
        }}
      />
    );
  }

  render();

  return {
    getValue: () => value,
    setValue: (val: string) => {
      value = val ?? '';
      render();
    },
    setError: (err?: string) => {
      error = err;
      render();
    },
    setDisabled: (val: boolean) => {
      disabled = Boolean(val);
      render();
    },
    focus: () => inputRef.current?.focus(),
    destroy: () => {
      if (root) {
        root.unmount();
        root = null;
      }
    },
  };
}

export interface VanillaTextareaConfig {
  id?: string;
  value?: string;
  label?: string;
  description?: string;
  error?: string;
  placeholder?: string;
  rows?: number;
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
  onChange?: (value: string) => void;
}

export interface VanillaTextareaController {
  getValue: () => string;
  setValue: (value: string) => void;
  setError: (error?: string) => void;
  setDisabled: (disabled: boolean) => void;
  focus: () => void;
  destroy: () => void;
}

export function mountTextarea(
  container: HTMLElement,
  config: VanillaTextareaConfig = {}
): VanillaTextareaController {
  let root: Root | null = createRoot(container);
  let value = config.value ?? '';
  let error = config.error;
  let disabled = Boolean(config.disabled);
  const taRef = { current: null as HTMLTextAreaElement | null };

  function render() {
    if (!root) return;
    root.render(
      <Textarea
        ref={(el) => {
          taRef.current = el;
        }}
        id={config.id}
        label={config.label}
        description={config.description}
        error={error}
        placeholder={config.placeholder}
        rows={config.rows}
        disabled={disabled}
        readOnly={config.readOnly}
        className={config.className}
        value={value}
        onChange={(e) => {
          value = e.target.value;
          render();
          config.onChange?.(value);
        }}
      />
    );
  }

  render();

  return {
    getValue: () => value,
    setValue: (val: string) => {
      value = val ?? '';
      render();
    },
    setError: (err?: string) => {
      error = err;
      render();
    },
    setDisabled: (val: boolean) => {
      disabled = Boolean(val);
      render();
    },
    focus: () => taRef.current?.focus(),
    destroy: () => {
      if (root) {
        root.unmount();
        root = null;
      }
    },
  };
}

export interface VanillaSearchInputConfig {
  value?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  onChange?: (value: string) => void;
  onClear?: () => void;
}

export interface VanillaSearchInputController {
  getValue: () => string;
  setValue: (value: string) => void;
  setDisabled: (disabled: boolean) => void;
  focus: () => void;
  destroy: () => void;
}

export function mountSearchInput(
  container: HTMLElement,
  config: VanillaSearchInputConfig = {}
): VanillaSearchInputController {
  let root: Root | null = createRoot(container);
  let value = config.value ?? '';
  let disabled = Boolean(config.disabled);
  const inputRef = { current: null as HTMLInputElement | null };

  function render() {
    if (!root) return;
    root.render(
      <SearchInput
        ref={(el) => {
          inputRef.current = el;
        }}
        value={value}
        placeholder={config.placeholder}
        disabled={disabled}
        className={config.className}
        inputClassName={config.inputClassName}
        onChange={(next) => {
          value = next;
          render();
          config.onChange?.(value);
        }}
        onClear={config.onClear}
      />
    );
  }

  render();

  return {
    getValue: () => value,
    setValue: (val: string) => {
      value = val ?? '';
      render();
    },
    setDisabled: (val: boolean) => {
      disabled = Boolean(val);
      render();
    },
    focus: () => inputRef.current?.focus(),
    destroy: () => {
      if (root) {
        root.unmount();
        root = null;
      }
    },
  };
}

export interface VanillaButtonConfig {
  label?: string;
  html?: string;
  iconHtml?: string;
  rightIconHtml?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  title?: string;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  onClick?: () => void;
}

export interface VanillaButtonController {
  setLabel: (label: string) => void;
  setLoading: (loading: boolean) => void;
  setDisabled: (disabled: boolean) => void;
  setVariant: (variant: ButtonVariant) => void;
  destroy: () => void;
}

export function mountButton(container: HTMLElement, config: VanillaButtonConfig = {}): VanillaButtonController {
  let root: Root | null = createRoot(container);
  let cfg = { ...config };

  function render() {
    if (!root) return;
    root.render(
      <Button
        variant={cfg.variant || 'secondary'}
        size={cfg.size || 'md'}
        loading={Boolean(cfg.loading)}
        disabled={Boolean(cfg.disabled)}
        title={cfg.title}
        type={cfg.type || 'button'}
        className={cfg.className}
        icon={cfg.iconHtml ? <HtmlFragment html={cfg.iconHtml} /> : undefined}
        rightIcon={cfg.rightIconHtml ? <HtmlFragment html={cfg.rightIconHtml} /> : undefined}
        onClick={() => cfg.onClick?.()}
      >
        {cfg.html ? <HtmlFragment html={cfg.html} /> : cfg.label}
      </Button>
    );
  }

  render();

  return {
    setLabel: (label: string) => {
      cfg = { ...cfg, label, html: undefined };
      render();
    },
    setLoading: (loading: boolean) => {
      cfg = { ...cfg, loading: Boolean(loading) };
      render();
    },
    setDisabled: (disabled: boolean) => {
      cfg = { ...cfg, disabled: Boolean(disabled) };
      render();
    },
    setVariant: (variant: ButtonVariant) => {
      cfg = { ...cfg, variant };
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

export interface VanillaCopyButtonConfig {
  value: string | (() => string);
  label?: string;
  copiedLabel?: string;
  title?: string;
  copiedTitle?: string;
  variant?: ButtonVariant | 'icon';
  size?: ButtonSize;
  disabled?: boolean;
  className?: string;
  onCopied?: (text: string) => void;
}

export interface VanillaCopyButtonController {
  setValue: (value: string | (() => string)) => void;
  setDisabled: (disabled: boolean) => void;
  destroy: () => void;
}

export function mountCopyButton(
  container: HTMLElement,
  config: VanillaCopyButtonConfig
): VanillaCopyButtonController {
  let root: Root | null = createRoot(container);
  let cfg = { ...config };

  function render() {
    if (!root) return;
    root.render(
      <CopyButton
        value={cfg.value}
        label={cfg.label}
        copiedLabel={cfg.copiedLabel}
        title={cfg.title}
        copiedTitle={cfg.copiedTitle}
        variant={cfg.variant}
        size={cfg.size}
        disabled={cfg.disabled}
        className={cfg.className}
        onCopied={cfg.onCopied}
      />
    );
  }

  render();

  return {
    setValue: (value: string | (() => string)) => {
      cfg = { ...cfg, value };
      render();
    },
    setDisabled: (disabled: boolean) => {
      cfg = { ...cfg, disabled: Boolean(disabled) };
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

export interface VanillaFormFieldConfig {
  label?: string;
  required?: boolean;
  hint?: string;
  description?: string;
  error?: string;
  rightSlotHtml?: string;
  htmlFor?: string;
  className?: string;
}

export interface VanillaFormFieldController {
  contentEl: HTMLElement;
  setLabel: (label?: string) => void;
  setError: (error?: string) => void;
  setHint: (hint?: string) => void;
  destroy: () => void;
}

export function mountFormField(
  container: HTMLElement,
  config: VanillaFormFieldConfig = {}
): VanillaFormFieldController {
  let root: Root | null = createRoot(container);
  let cfg = { ...config };
  const contentEl = document.createElement('div');
  contentEl.className = 'w-full min-w-0';

  function render() {
    if (!root) return;
    root.render(
      <FormField
        label={cfg.label}
        required={cfg.required}
        hint={cfg.hint}
        description={cfg.description}
        error={cfg.error}
        htmlFor={cfg.htmlFor}
        className={cfg.className}
        rightSlot={cfg.rightSlotHtml ? <HtmlFragment html={cfg.rightSlotHtml} /> : undefined}
      >
        <SlotHost slot={contentEl} className="w-full min-w-0" />
      </FormField>
    );
  }

  render();

  return {
    contentEl,
    setLabel: (label?: string) => {
      cfg = { ...cfg, label };
      render();
    },
    setError: (error?: string) => {
      cfg = { ...cfg, error };
      render();
    },
    setHint: (hint?: string) => {
      cfg = { ...cfg, hint, description: undefined };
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
