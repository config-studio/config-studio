import React from 'react';
import { Badge } from '@config-studio/ui';
import { Table, TableColumn, TableSortState } from '@config-studio/ui';
import { List, ListItem, ListTone, ListVariant } from '@config-studio/ui';
import {
  createMountRoot,
  EffectWrapper,
  HtmlFragment,
  renderVanillaActionButtons,
  renderVanillaValue,
  VanillaActionButton,
  VanillaBadgeSpec,
  VanillaCellValue,
} from './utils';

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
  const host = createMountRoot(container);
  let cfg: VanillaTableConfig<T> = { ...initialConfig };
  let selectedKeys = new Set<string | number>(initialConfig.selectedKeys || []);
  let renderSeq = 0;

  function render() {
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

    host.render(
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
    destroy: host.destroy,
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
  const host = createMountRoot(container);
  let cfg: VanillaListConfig = { ...initialConfig };
  let renderSeq = 0;

  function render() {
    renderSeq += 1;
    const items = cfg.items || [];

    host.render(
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
    destroy: host.destroy,
  };
}
