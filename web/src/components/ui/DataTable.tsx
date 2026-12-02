import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { Checkbox } from './Checkbox';
import { EmptyState } from './EmptyState';
import { ScrollArea } from './ScrollArea';

export type TableAlign = 'left' | 'center' | 'right';
export type TableHideBreakpoint = 'sm' | 'md' | 'lg';

export interface TableSortState {
  key: string;
  direction: 'asc' | 'desc';
}

export interface TableColumn<T = any> {
  key: string;
  label: React.ReactNode;
  align?: TableAlign;
  width?: string | number;
  hideBelow?: TableHideBreakpoint;
  sortable?: boolean;
  sortValue?: (row: T) => string | number | null | undefined;
  headerClassName?: string;
  cellClassName?: string;
  render?: (row: T, index: number) => React.ReactNode;
}

export interface TableProps<T = any> {
  columns: TableColumn<T>[];
  data: T[];
  rowKey?: keyof T | ((row: T, index: number) => string | number);
  loading?: boolean;
  loadingText?: string;
  emptyIcon?: React.ReactNode;
  emptyTitle?: React.ReactNode;
  emptyDescription?: React.ReactNode;
  emptyAction?: React.ReactNode;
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
  selectedKeys?: Set<string | number> | Array<string | number>;
  onSelectionChange?: (keys: Set<string | number>) => void;
  isRowSelectable?: (row: T, index: number) => boolean;
  sort?: TableSortState | null;
  defaultSort?: TableSortState | null;
  onSortChange?: (sort: TableSortState | null) => void;
  activeRowKey?: string | number | null;
  highlightRow?: (row: T, index: number) => boolean;
  rowClassName?: string | ((row: T, index: number) => string);
  rowProps?: (row: T, index: number) => React.HTMLAttributes<HTMLTableRowElement>;
  onRowClick?: (row: T, index: number, e: React.MouseEvent<HTMLTableRowElement>) => void;
  onRowDoubleClick?: (row: T, index: number, e: React.MouseEvent<HTMLTableRowElement>) => void;
  onRowContextMenu?: (row: T, index: number, e: React.MouseEvent<HTMLTableRowElement>) => void;
  onContainerContextMenu?: (e: React.MouseEvent<HTMLDivElement>) => void;
  leadingRow?: React.ReactNode;
  className?: string;
  scrollClassName?: string;
  tableClassName?: string;
}

const alignClassMap: Record<TableAlign, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

const hideBelowClassMap: Record<TableHideBreakpoint, string> = {
  sm: 'hidden sm:table-cell',
  md: 'hidden md:table-cell',
  lg: 'hidden lg:table-cell',
};

function resolveRowKey<T>(
  row: T,
  index: number,
  rowKey?: keyof T | ((row: T, index: number) => string | number)
): string | number {
  if (typeof rowKey === 'function') return rowKey(row, index);
  if (rowKey !== undefined && row !== null && typeof row === 'object') {
    const val = (row as Record<string, any>)[rowKey as string];
    if (val !== undefined && val !== null) return val;
  }
  if (row !== null && typeof row === 'object' && 'id' in (row as Record<string, any>)) {
    const id = (row as Record<string, any>).id;
    if (id !== undefined && id !== null) return id;
  }
  return index;
}

export function Table<T = any>({
  columns,
  data,
  rowKey,
  loading = false,
  loadingText = 'Загрузка...',
  emptyIcon,
  emptyTitle = 'Данные не найдены',
  emptyDescription,
  emptyAction,
  stickyHeader = true,
  dense = false,
  striped = false,
  bordered = true,
  maxHeight,
  minHeight,
  height,
  fillHeight = false,
  orientation = 'both',
  horizontalWheel,
  selectable = false,
  selectedKeys,
  onSelectionChange,
  isRowSelectable,
  sort: controlledSort,
  defaultSort = null,
  onSortChange,
  activeRowKey,
  highlightRow,
  rowClassName,
  rowProps,
  onRowClick,
  onRowDoubleClick,
  onRowContextMenu,
  onContainerContextMenu,
  leadingRow,
  className = '',
  scrollClassName = '',
  tableClassName = '',
}: TableProps<T>) {
  const [internalSort, setInternalSort] = useState<TableSortState | null>(defaultSort);
  const activeSort = controlledSort !== undefined ? controlledSort : internalSort;

  const selectedSet = useMemo(() => {
    if (!selectedKeys) return new Set<string | number>();
    return selectedKeys instanceof Set ? selectedKeys : new Set(selectedKeys);
  }, [selectedKeys]);

  const sortedData = useMemo(() => {
    if (!activeSort || (controlledSort !== undefined && onSortChange)) {
      return data;
    }
    const col = columns.find((c) => c.key === activeSort.key);
    if (!col) return data;

    const factor = activeSort.direction === 'asc' ? 1 : -1;
    return [...data].sort((a, b) => {
      const va = col.sortValue ? col.sortValue(a) : (a as Record<string, any>)?.[col.key];
      const vb = col.sortValue ? col.sortValue(b) : (b as Record<string, any>)?.[col.key];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === 'number' && typeof vb === 'number') {
        return (va - vb) * factor;
      }
      return String(va).localeCompare(String(vb), undefined, { numeric: true, sensitivity: 'base' }) * factor;
    });
  }, [data, columns, activeSort, controlledSort, onSortChange]);

  const selectableKeys = useMemo(() => {
    if (!selectable) return [] as Array<string | number>;
    return sortedData
      .map((row, idx) => ({ row, idx, key: resolveRowKey(row, idx, rowKey) }))
      .filter(({ row, idx }) => !isRowSelectable || isRowSelectable(row, idx))
      .map(({ key }) => key);
  }, [selectable, sortedData, rowKey, isRowSelectable]);

  const allSelected =
    selectable && selectableKeys.length > 0 && selectableKeys.every((key) => selectedSet.has(key));
  const someSelected =
    selectable && !allSelected && selectableKeys.some((key) => selectedSet.has(key));

  const toggleAll = (checked: boolean) => {
    if (!onSelectionChange) return;
    const next = new Set(selectedSet);
    if (checked) {
      selectableKeys.forEach((key) => next.add(key));
    } else {
      selectableKeys.forEach((key) => next.delete(key));
    }
    onSelectionChange(next);
  };

  const toggleOne = (key: string | number, checked: boolean) => {
    if (!onSelectionChange) return;
    const next = new Set(selectedSet);
    if (checked) {
      next.add(key);
    } else {
      next.delete(key);
    }
    onSelectionChange(next);
  };

  const handleSortClick = (col: TableColumn<T>) => {
    if (!col.sortable) return;
    let nextSort: TableSortState | null;
    if (!activeSort || activeSort.key !== col.key) {
      nextSort = { key: col.key, direction: 'asc' };
    } else if (activeSort.direction === 'asc') {
      nextSort = { key: col.key, direction: 'desc' };
    } else {
      nextSort = null;
    }
    if (controlledSort === undefined) {
      setInternalSort(nextSort);
    }
    onSortChange?.(nextSort);
  };

  const cellPad = dense ? 'py-1.5 px-2.5' : 'py-2.5 px-3';
  const headerPad = dense ? 'py-1.5 px-2.5' : 'py-2 px-3';
  const showEmpty = !loading && sortedData.length === 0 && !leadingRow;

  const containerClasses = [
    bordered ? 'rounded-xl border border-base-border bg-base overflow-hidden' : '',
    fillHeight ? 'h-full flex flex-col min-h-0' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={containerClasses} onContextMenu={onContainerContextMenu}>
      <ScrollArea
        orientation={orientation}
        maxHeight={maxHeight}
        minHeight={minHeight}
        height={height}
        horizontalWheel={horizontalWheel}
        className={`${fillHeight ? 'flex-1 min-h-0' : ''} ${scrollClassName}`}
        contentClassName={fillHeight ? 'h-full min-h-full' : 'min-h-full'}
      >
        {loading ? (
          <EmptyState loading loadingText={loadingText} bordered={false} />
        ) : showEmpty ? (
          <EmptyState
            icon={emptyIcon}
            title={emptyTitle}
            description={emptyDescription}
            action={emptyAction}
            bordered={false}
          />
        ) : (
          <table className={`w-full border-collapse text-left text-xs ${tableClassName}`}>
            <thead
              className={`${
                stickyHeader ? 'sticky top-0 z-10 backdrop-blur-xs' : ''
              } bg-base-surface/95 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] border-b border-base-border select-none`}
            >
              <tr>
                {selectable && (
                  <th className={`${headerPad} w-9 text-center`}>
                    <div className="inline-flex items-center justify-center">
                      <Checkbox
                        size="sm"
                        checked={allSelected}
                        indeterminate={someSelected}
                        disabled={selectableKeys.length === 0}
                        onChange={toggleAll}
                      />
                    </div>
                  </th>
                )}
                {columns.map((col) => {
                  const alignCls = alignClassMap[col.align || 'left'];
                  const hideCls = col.hideBelow ? hideBelowClassMap[col.hideBelow] : '';
                  const isSorted = activeSort?.key === col.key;
                  const justifyCls =
                    col.align === 'right'
                      ? 'justify-end'
                      : col.align === 'center'
                      ? 'justify-center'
                      : 'justify-start';
                  return (
                    <th
                      key={col.key}
                      style={col.width !== undefined ? { width: col.width } : undefined}
                      onClick={() => handleSortClick(col)}
                      className={`${headerPad} ${alignCls} ${hideCls} ${
                        col.sortable ? 'cursor-pointer hover:text-[var(--text-primary)] transition-colors' : ''
                      } ${col.headerClassName || ''}`}
                    >
                      <span className={`inline-flex items-center gap-1 ${justifyCls}`}>
                        <span>{col.label}</span>
                        {col.sortable && (
                          <span className={isSorted ? 'text-accent' : 'opacity-45'}>
                            {isSorted && activeSort?.direction === 'asc' ? (
                              <ArrowUp size={11} />
                            ) : isSorted && activeSort?.direction === 'desc' ? (
                              <ArrowDown size={11} />
                            ) : (
                              <ArrowUpDown size={11} />
                            )}
                          </span>
                        )}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-base-border/50 text-[var(--text-primary)]">
              {leadingRow}
              {sortedData.map((row, index) => {
                const key = resolveRowKey(row, index, rowKey);
                const isSelected = selectable && selectedSet.has(key);
                const isActive = activeRowKey !== undefined && activeRowKey !== null && key === activeRowKey;
                const isHighlighted = highlightRow ? highlightRow(row, index) : false;
                const rowCanSelect = !isRowSelectable || isRowSelectable(row, index);
                const extraProps = rowProps ? rowProps(row, index) : undefined;
                const customRowClass =
                  typeof rowClassName === 'function' ? rowClassName(row, index) : rowClassName || '';

                const stateCls =
                  isSelected || isActive || isHighlighted
                    ? 'bg-accent/10 hover:bg-accent/15'
                    : striped && index % 2 === 1
                    ? 'bg-base-surface/25 hover:bg-base-surface-hover/60'
                    : 'hover:bg-base-surface-hover/60';

                const clickableCls = onRowClick || onRowDoubleClick ? 'cursor-pointer' : '';

                return (
                  <tr
                    key={String(key)}
                    {...extraProps}
                    onClick={(e) => {
                      extraProps?.onClick?.(e);
                      onRowClick?.(row, index, e);
                    }}
                    onDoubleClick={(e) => {
                      extraProps?.onDoubleClick?.(e);
                      onRowDoubleClick?.(row, index, e);
                    }}
                    onContextMenu={(e) => {
                      extraProps?.onContextMenu?.(e);
                      onRowContextMenu?.(row, index, e);
                    }}
                    className={`transition-colors ${stateCls} ${clickableCls} ${customRowClass} ${
                      extraProps?.className || ''
                    }`}
                  >
                    {selectable && (
                      <td
                        className={`${cellPad} text-center align-middle`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-center">
                          <Checkbox
                            size="sm"
                            checked={isSelected}
                            disabled={!rowCanSelect}
                            onChange={(checked) => toggleOne(key, checked)}
                          />
                        </div>
                      </td>
                    )}
                    {columns.map((col) => {
                      const alignCls = alignClassMap[col.align || 'left'];
                      const hideCls = col.hideBelow ? hideBelowClassMap[col.hideBelow] : '';
                      const content = col.render
                        ? col.render(row, index)
                        : ((row as Record<string, any>)?.[col.key] ?? '—');

                      return (
                        <td
                          key={col.key}
                          className={`${cellPad} ${alignCls} ${hideCls} align-middle ${col.cellClassName || ''}`}
                        >
                          {content}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </ScrollArea>
    </div>
  );
}

export const DataTable = Table;
