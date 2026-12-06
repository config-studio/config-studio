import React from 'react';
import { Folder, FolderPlus, RefreshCw, CornerLeftUp, Home } from 'lucide-react';
import { SSHHost } from '../../../types';
import { formatBytes } from '../../../utils/color';
import { Table, TableColumn } from '@config-studio/ui';
import { FileFormatIcon } from '../../icons/FileFormatIcon';
import { FileEntry, PaneSide, PaneState } from './types';
import { HostPickerGrid } from './HostPickerGrid';

interface DualPaneColumnProps {
  pane: PaneSide;
  state: PaneState;
  hosts: SSHHost[];
  allowPicker?: boolean;
  isActive: boolean;
  isDragOver: boolean;
  onFocus: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onHostChange: (hostId: string) => void;
  onNavigate: (target: string) => void;
  onCreateFolder: () => void;
  onRefresh: () => void;
  onFilterChange: (val: string) => void;
  onSelectEntry: (name: string) => void;
  onOpenDir: (nextPath: string) => void;
  onOpenFile: (item: FileEntry) => void;
  onStartDrag: (item: FileEntry) => void;
  onContextMenu: (x: number, y: number, entry?: FileEntry) => void;
}

export const DualPaneColumn: React.FC<DualPaneColumnProps> = ({
  state,
  hosts,
  allowPicker = false,
  isActive,
  isDragOver,
  onFocus,
  onDragOver,
  onDragLeave,
  onDrop,
  onHostChange,
  onNavigate,
  onCreateFolder,
  onRefresh,
  onFilterChange,
  onSelectEntry,
  onOpenDir,
  onOpenFile,
  onStartDrag,
  onContextMenu,
}) => {
  const { hostId, path, entries, loading, filter, selectedName } = state;
  const isPicker = hostId === '__picker__';

  const filtered = entries.filter(
    (e) => !filter || e.name.toLowerCase().includes(filter.toLowerCase())
  );

  const columns: TableColumn<FileEntry>[] = [
    {
      key: 'name',
      label: 'Имя',
      sortable: true,
      sortValue: (row) => `${row.isDir ? '0' : '1'}_${row.name}`,
      cellClassName: 'max-w-[16rem]',
      render: (item) => (
        <div className="flex items-center space-x-2 truncate">
          {item.isDir ? (
            <Folder className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          ) : (
            <FileFormatIcon filename={item.name} className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className={`truncate ${item.isDir ? 'text-amber-500 dark:text-amber-300 font-bold' : ''}`}>
            {item.name}
          </span>
        </div>
      ),
    },
    {
      key: 'permissions',
      label: 'Права',
      width: '6rem',
      hideBelow: 'sm',
      cellClassName: 'text-[var(--text-muted)] text-[10px] font-mono',
      render: (item) => item.permissions || '-',
    },
    {
      key: 'modTime',
      label: 'Изменён',
      width: '7.5rem',
      hideBelow: 'md',
      sortable: true,
      cellClassName: 'text-[var(--text-muted)] text-[10px]',
      render: (item) => {
        if (!item.modTime) return '-';
        const d = new Date(item.modTime);
        return Number.isNaN(d.getTime())
          ? item.modTime
          : d.toLocaleString(undefined, {
              month: 'short',
              day: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
            });
      },
    },
    {
      key: 'size',
      label: 'Размер',
      width: '5rem',
      align: 'right',
      sortable: true,
      sortValue: (row) => (row.isDir ? -1 : row.size),
      cellClassName: 'text-[var(--text-muted)] text-[10px] font-mono',
      render: (item) => (item.isDir ? '-' : formatBytes(item.size)),
    },
  ];

  const upRow =
    path && path !== '/' ? (
      <tr
        onClick={() => onNavigate('..')}
        className="hover:bg-base-surface-hover/60 cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)]"
      >
        <td colSpan={4} className="py-1.5 px-2.5 flex items-center space-x-2">
          <CornerLeftUp className="w-3.5 h-3.5 text-accent" />
          <span>.. (Вверх)</span>
        </td>
      </tr>
    ) : undefined;

  return (
    <div
      onClick={onFocus}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`flex flex-col min-h-0 relative transition-colors ${
        isActive ? 'ring-1 ring-accent/30' : ''
      } ${isDragOver ? 'bg-accent/5 ring-2 ring-accent' : ''}`}
    >
      <div className="p-2 border-b border-base-border bg-base-surface flex items-center justify-between gap-2 shrink-0">
        <div className="flex-1 max-w-xs">
          <select
            value={hostId}
            onChange={(e) => onHostChange(e.target.value)}
            className="w-full bg-base border border-base-border rounded-xl px-2.5 py-1.5 text-xs text-gray-800 dark:text-gray-200 focus:outline-none focus:border-accent cursor-pointer"
          >
            {allowPicker && <option value="__picker__">🖥️ Выберите хост...</option>}
            <option value="local">💻 Локальный ПК (Воркспейс)</option>
            {hosts.map((h) => (
              <option key={h.id} value={h.id}>
                🟢 🖧 {h.name} ({h.host})
              </option>
            ))}
          </select>
        </div>

        {!isPicker && (
          <div className="flex items-center space-x-1 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="p-1.5 rounded-lg text-gray-400 hover:text-accent hover:bg-black/5 dark:hover:bg-white/10 transition"
              title="В корень (/)"
            >
              <span className="font-mono text-xs font-bold">/</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('~')}
              className="p-1.5 rounded-lg text-gray-400 hover:text-accent hover:bg-black/5 dark:hover:bg-white/10 transition"
              title="Домой (~)"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('..')}
              className="p-1.5 rounded-lg text-gray-400 hover:text-accent hover:bg-black/5 dark:hover:bg-white/10 transition"
              title="На уровень вверх (⤴)"
            >
              <CornerLeftUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onCreateFolder}
              className="p-1.5 rounded-lg text-gray-400 hover:text-accent hover:bg-black/5 dark:hover:bg-white/10 transition"
              title="Создать папку (F7)"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onRefresh}
              className={`p-1.5 rounded-lg text-gray-400 hover:text-accent hover:bg-black/5 dark:hover:bg-white/10 transition ${
                loading ? 'animate-spin text-accent' : ''
              }`}
              title="Обновить"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {isPicker ? (
        <HostPickerGrid
          hosts={hosts}
          filter={filter}
          onFilterChange={onFilterChange}
          onSelectLocal={() => onHostChange('local')}
          onSelectHost={(id) => onHostChange(id)}
        />
      ) : (
        <>
          <div className="px-3 py-1.5 bg-black/5 dark:bg-black/20 border-b border-base-border flex items-center justify-between gap-2 text-xs shrink-0 font-mono">
            <div className="truncate text-gray-600 dark:text-gray-300">
              <span className="text-accent font-semibold">
                {hostId === 'local' ? 'local:' : `${hostId}:`}
              </span>
              <span className="ml-1">{path || '/'}</span>
            </div>
            <input
              type="text"
              value={filter}
              onChange={(e) => onFilterChange(e.target.value)}
              placeholder="Фильтр..."
              className="w-24 sm:w-32 px-2 py-0.5 rounded-lg bg-base border border-base-border text-xs focus:outline-none focus:border-accent"
            />
          </div>

          <div className="flex-1 min-h-0 flex flex-col">
            <Table<FileEntry>
              columns={columns}
              data={filtered}
              rowKey={(item) => item.name}
              dense
              bordered={false}
              fillHeight
              loading={loading && entries.length === 0}
              loadingText="Загрузка каталога..."
              emptyTitle="Каталог пуст"
              activeRowKey={selectedName}
              inactive={!isActive}
              leadingRow={upRow}
              tableClassName="font-mono text-[11px]"
              rowProps={(item) => ({
                draggable: !item.isDir,
                onDragStart: () => onStartDrag(item),
              })}
              onRowClick={(item) => onSelectEntry(item.name)}
              onRowDoubleClick={(item) => {
                if (item.isDir) {
                  const next = path.replace(/\/+$/, '') + '/' + item.name;
                  onOpenDir(next);
                } else {
                  onOpenFile(item);
                }
              }}
              onRowContextMenu={(item, _idx, e) => {
                e.preventDefault();
                e.stopPropagation();
                onFocus();
                onSelectEntry(item.name);
                onContextMenu(e.clientX, e.clientY, item);
              }}
              onContainerContextMenu={(e) => {
                e.preventDefault();
                onFocus();
                onContextMenu(e.clientX, e.clientY);
              }}
            />
          </div>
        </>
      )}
    </div>
  );
};
