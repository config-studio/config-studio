import React from 'react';
import {
  Server,
  Folder,
  FolderPlus,
  RefreshCw,
  Trash2,
  Copy,
  Move,
  CheckCircle,
  Edit2,
  FileCode,
} from 'lucide-react';
import { Modal, ContextMenu, ContextMenuItem, ScrollArea, copyToClipboard } from '@config-studio/ui';
import { SSHHost, Settings, WorkspaceRoot } from '../../types';
import { translations } from '../../utils/i18n';
import { DualPaneColumn } from './dual-pane/DualPaneColumn';
import { useDualPaneController } from './dual-pane/useDualPaneController';
import { FileEntry, PaneSide } from './dual-pane/types';

export interface SftpDualPaneModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialHost: SSHHost | null;
  initialPath?: string;
  workspaces?: WorkspaceRoot[];
  activeRootId?: string;
  onOpenFile?: (host: SSHHost | null, path: string) => void;
  settings: Settings;
}

export const SftpDualPaneModal: React.FC<SftpDualPaneModalProps> = ({
  isOpen,
  onClose,
  initialHost,
  initialPath = '/etc',
  workspaces = [],
  activeRootId,
  onOpenFile,
  settings,
}) => {
  const t = translations[settings.language] || translations.ru;
  const ctrl = useDualPaneController({
    isOpen,
    initialHost,
    initialPath,
    workspaces,
    activeRootId,
    newFolderPrompt: t.newFolderPrompt,
    onClose,
  });

  if (!isOpen) return null;

  const getPaneContextMenuItems = (pane: PaneSide, item?: FileEntry): ContextMenuItem[] => {
    const state = pane === 'left' ? ctrl.left : ctrl.right;
    const otherState = pane === 'left' ? ctrl.right : ctrl.left;
    if (state.hostId === '__picker__') return [];

    if (!item) {
      return [
        {
          id: 'new-folder',
          label: settings.language === 'en' ? 'New Folder...' : 'Новая папка...',
          icon: <FolderPlus className="w-4 h-4 text-accent" />,
          shortcut: 'F7',
          onClick: () => ctrl.handleCreateFolder(pane),
        },
        {
          id: 'refresh',
          label: settings.language === 'en' ? 'Refresh' : 'Обновить',
          icon: <RefreshCw className="w-4 h-4 text-gray-400" />,
          onClick: () => ctrl.loadDirectory(pane, state.path, state.hostId),
        },
      ];
    }

    const items: ContextMenuItem[] = [];
    if (item.isDir) {
      items.push({
        id: 'open-dir',
        label: settings.language === 'en' ? 'Open Folder' : 'Открыть папку',
        icon: <Folder className="w-4 h-4 text-amber-400" />,
        onClick: () => ctrl.loadDirectory(pane, state.path.replace(/\/+$/, '') + '/' + item.name, state.hostId),
      });
    } else {
      items.push({
        id: 'open-editor',
        label: settings.language === 'en' ? 'Open in Editor' : 'Открыть в редакторе',
        icon: <FileCode className="w-4 h-4 text-accent" />,
        onClick: () => {
          const host = state.hostId === 'local' ? null : ctrl.hosts.find((h) => h.id === state.hostId) || null;
          onOpenFile?.(host, item.path);
          onClose();
        },
      });
    }

    if (!item.isDir && otherState.hostId !== '__picker__') {
      items.push(
        {
          id: 'transfer-copy',
          label: settings.language === 'en' ? 'Copy to Opposite Pane' : 'Копировать в противоположную панель',
          icon: <Copy className="w-4 h-4 text-accent" />,
          shortcut: 'F5',
          onClick: () => ctrl.transferFile(pane, item, false),
        },
        {
          id: 'transfer-move',
          label: settings.language === 'en' ? 'Move to Opposite Pane' : 'Переместить в противоположную панель',
          icon: <Move className="w-4 h-4 text-sky-400" />,
          shortcut: 'F6',
          onClick: () => ctrl.transferFile(pane, item, true),
        }
      );
    }

    items.push(
      {
        id: 'copy-path',
        label: settings.language === 'en' ? 'Copy Path' : 'Копировать путь',
        icon: <Copy className="w-4 h-4 text-gray-400" />,
        shortcut: 'Ctrl+C',
        onClick: () => {
          void copyToClipboard(item.path);
          ctrl.showToast(settings.language === 'en' ? 'Path copied to clipboard' : 'Путь скопирован в буфер');
        },
      },
      {
        id: 'rename',
        label: settings.language === 'en' ? 'Rename' : 'Переименовать',
        icon: <Edit2 className="w-4 h-4 text-gray-400" />,
        shortcut: 'F2',
        onClick: () => ctrl.handleRename(pane, item),
      },
      {
        id: 'new-folder',
        label: settings.language === 'en' ? 'New Folder...' : 'Новая папка...',
        icon: <FolderPlus className="w-4 h-4 text-accent" />,
        shortcut: 'F7',
        onClick: () => ctrl.handleCreateFolder(pane),
      },
      {
        id: 'delete',
        label: settings.language === 'en' ? 'Delete' : 'Удалить',
        icon: <Trash2 className="w-4 h-4 text-red-500" />,
        danger: true,
        shortcut: 'F8',
        onClick: () => ctrl.handleDelete(pane, item),
      }
    );

    return items;
  };

  const renderPane = (pane: PaneSide) => {
    const state = pane === 'left' ? ctrl.left : ctrl.right;
    const setPane = pane === 'left' ? ctrl.setLeft : ctrl.setRight;
    const oppositePane: PaneSide = pane === 'left' ? 'right' : 'left';

    return (
      <DualPaneColumn
        pane={pane}
        state={state}
        hosts={ctrl.hosts}
        allowPicker={pane === 'right'}
        isActive={ctrl.activePane === pane}
        isDragOver={ctrl.dragOverPane === pane}
        onFocus={() => ctrl.setActivePane(pane)}
        onDragOver={(e) => {
          e.preventDefault();
          ctrl.setDragOverPane(pane);
        }}
        onDragLeave={() => ctrl.setDragOverPane(null)}
        onDrop={(e) => {
          e.preventDefault();
          ctrl.setDragOverPane(null);
          if (ctrl.draggedItem && ctrl.draggedItem.sourcePane === oppositePane) {
            ctrl.transferFile(oppositePane, ctrl.draggedItem.item, false);
          }
        }}
        onHostChange={(hostId) => ctrl.changePaneHost(pane, hostId)}
        onNavigate={(target) => ctrl.navigatePane(pane, target)}
        onCreateFolder={() => ctrl.handleCreateFolder(pane)}
        onRefresh={() => ctrl.loadDirectory(pane, state.path, state.hostId)}
        onFilterChange={(val) => setPane((prev) => ({ ...prev, filter: val }))}
        onSelectEntry={(name) => setPane((prev) => ({ ...prev, selectedName: name }))}
        onOpenDir={(nextPath) => ctrl.loadDirectory(pane, nextPath, state.hostId)}
        onOpenFile={(item) => {
          const host = state.hostId === 'local' ? null : ctrl.hosts.find((h) => h.id === state.hostId) || null;
          onOpenFile?.(host, item.path);
          onClose();
        }}
        onStartDrag={(item) => ctrl.setDraggedItem({ sourcePane: pane, item })}
        onContextMenu={(x, y, entry) => ctrl.setContextMenuState({ x, y, pane, entry })}
      />
    );
  };

  const activeState = ctrl.activePane === 'left' ? ctrl.left : ctrl.right;
  const activeItem = activeState.entries.find((f) => f.name === activeState.selectedName);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xxl"
      height="full"
      allowMaximize={true}
      defaultMaximized={false}
      className="p-0 overflow-hidden bg-base-surface border border-base-border shadow-2xl flex flex-col"
    >
      <Modal.Header
        title="SFTP Двухпанельный файловый менеджер"
        subtitle="Синхронизация и прямая передача файлов Local ↔ SFTP и Server ↔ Server"
        badge={
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent/10 text-accent border border-accent/20 font-mono">
            Dual-Pane
          </span>
        }
        icon={
          <div className="w-8 h-8 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
            <Server className="w-4 h-4" />
          </div>
        }
        className="px-4 py-2.5 bg-base-surface"
      />

      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-base-border min-h-0 bg-base select-none">
        {renderPane('left')}
        {renderPane('right')}
      </div>

      <div className="h-11 bg-base-surface border-t border-base-border px-3 flex items-center justify-between shrink-0 text-xs select-none">
        <ScrollArea orientation="horizontal" contentClassName="flex items-center space-x-1.5">
          <button
            type="button"
            onClick={() => (activeItem ? ctrl.transferFile(ctrl.activePane, activeItem, false) : ctrl.showToast('Выберите файл для копирования'))}
            className="px-2.5 py-1 rounded-lg bg-base hover:bg-black/5 dark:hover:bg-white/5 text-gray-700 dark:text-gray-200 border border-base-border transition flex items-center gap-1 active:scale-95"
          >
            <kbd className="px-1 py-0.5 rounded bg-black/10 dark:bg-black/30 text-[10px] text-accent font-mono">F5</kbd>
            <span>Копировать</span>
          </button>
          <button
            type="button"
            onClick={() => (activeItem ? ctrl.transferFile(ctrl.activePane, activeItem, true) : ctrl.showToast('Выберите файл для перемещения'))}
            className="px-2.5 py-1 rounded-lg bg-base hover:bg-black/5 dark:hover:bg-white/5 text-gray-700 dark:text-gray-200 border border-base-border transition flex items-center gap-1 active:scale-95"
          >
            <kbd className="px-1 py-0.5 rounded bg-black/10 dark:bg-black/30 text-[10px] text-accent font-mono">F6</kbd>
            <span>Переместить</span>
          </button>
          <button
            type="button"
            onClick={() => ctrl.handleCreateFolder(ctrl.activePane)}
            className="px-2.5 py-1 rounded-lg bg-base hover:bg-black/5 dark:hover:bg-white/5 text-gray-700 dark:text-gray-200 border border-base-border transition flex items-center gap-1 active:scale-95"
          >
            <kbd className="px-1 py-0.5 rounded bg-black/10 dark:bg-black/30 text-[10px] text-accent font-mono">F7</kbd>
            <span>Папка</span>
          </button>
          <button
            type="button"
            onClick={() => ctrl.handleDelete(ctrl.activePane)}
            className="px-2.5 py-1 rounded-lg bg-base hover:bg-rose-500/10 text-rose-500 border border-base-border hover:border-rose-500/30 transition flex items-center gap-1 active:scale-95"
          >
            <kbd className="px-1 py-0.5 rounded bg-black/10 dark:bg-black/30 text-[10px] text-rose-500 font-mono">F8</kbd>
            <span>Удалить</span>
          </button>
        </ScrollArea>

        <div className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-accent animate-pulse" />
          <span className="truncate max-w-xs sm:max-w-md">{ctrl.statusText}</span>
        </div>
      </div>

      {ctrl.toastMessage && (
        <div className="fixed bottom-6 right-6 max-w-sm bg-base-surface border border-accent/40 text-gray-900 dark:text-gray-100 px-4 py-2.5 rounded-xl shadow-2xl transition-all duration-300 flex items-center gap-2.5 z-50 text-xs animate-in slide-in-from-bottom-2">
          <CheckCircle className="w-4 h-4 text-accent shrink-0" />
          <span>{ctrl.toastMessage}</span>
        </div>
      )}

      {ctrl.contextMenuState && (
        <ContextMenu
          x={ctrl.contextMenuState.x}
          y={ctrl.contextMenuState.y}
          items={getPaneContextMenuItems(ctrl.contextMenuState.pane, ctrl.contextMenuState.entry)}
          target={ctrl.contextMenuState.entry}
          onClose={() => ctrl.setContextMenuState(null)}
        />
      )}
    </Modal>
  );
};
