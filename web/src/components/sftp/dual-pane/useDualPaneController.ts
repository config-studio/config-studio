import { useState, useEffect, useRef, useCallback } from 'react';
import { SSHHost, WorkspaceRoot, SFTPFileInfo } from '../../../types';
import { sshHostService } from '../../../services/sshHosts';
import { api, toSftpHostPayload } from '../../../services/api';
import { openConfirmDialog, openPromptDialog } from '../../../services/uiBridge/vanillaControls';
import { joinSafePath, resolveSafeParentDir } from '../../../utils/pathSecurity';
import { FileEntry, PaneSide, PaneState, DualPaneContextMenuState } from './types';

interface UseDualPaneControllerParams {
  isOpen: boolean;
  initialHost: SSHHost | null;
  initialPath: string;
  workspaces: WorkspaceRoot[];
  activeRootId?: string;
  newFolderPrompt?: string;
  onClose: () => void;
}

export function useDualPaneController({
  isOpen,
  initialHost,
  initialPath,
  workspaces,
  activeRootId,
  newFolderPrompt,
  onClose,
}: UseDualPaneControllerParams) {
  const [hosts, setHosts] = useState<SSHHost[]>(() => sshHostService.list());

  const [left, setLeft] = useState<PaneState>(() => ({
    hostId: initialHost?.id || hosts[0]?.id || 'local',
    path: initialPath,
    entries: [],
    loading: false,
    filter: '',
    selectedName: null,
  }));

  const [right, setRight] = useState<PaneState>({
    hostId: '__picker__',
    path: '/etc',
    entries: [],
    loading: false,
    filter: '',
    selectedName: null,
  });

  const [activePane, setActivePane] = useState<PaneSide>('left');
  const [statusText, setStatusText] = useState('Готов к работе. Перетащите файлы между панелями.');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [draggedItem, setDraggedItem] = useState<{ sourcePane: PaneSide; item: FileEntry } | null>(null);
  const [dragOverPane, setDragOverPane] = useState<PaneSide | null>(null);
  const [contextMenuState, setContextMenuState] = useState<DualPaneContextMenuState | null>(null);

  const reqIdsRef = useRef<{ left: number; right: number }>({ left: 0, right: 0 });
  const toastTimeoutRef = useRef<any>(null);

  useEffect(() => {
    const unsub = sshHostService.subscribe((updated) => setHosts(updated));
    return () => {
      unsub();
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToastMessage(null), 3500);
  }, []);

  const loadDirectory = useCallback(
    async (pane: PaneSide, dirPath: string, hostId: string) => {
      if (hostId === '__picker__') return;
      const setPane = pane === 'left' ? setLeft : setRight;
      const currentReqId = ++reqIdsRef.current[pane];
      setPane((prev) => ({ ...prev, loading: true, selectedName: null }));

      try {
        if (hostId === 'local') {
          const root = activeRootId || workspaces[0]?.id || '';
          const res = await api.getTree(dirPath, root);
          if (currentReqId !== reqIdsRef.current[pane]) return;
          const mapped: FileEntry[] = (res.items || []).map((it) => ({
            name: it.name,
            path: it.path,
            isDir: it.isDir,
            size: it.size || 0,
            permissions: it.isDir ? 'drwxr-xr-x' : '-rw-r--r--',
            modTime: it.modTime || '',
          }));
          setPane((prev) => ({ ...prev, entries: mapped, path: dirPath }));
        } else {
          const host = hosts.find((h) => h.id === hostId);
          if (!host) throw new Error('Хост не найден');
          const res = await api.sftpList({ ...toSftpHostPayload(host), path: dirPath });
          if (currentReqId !== reqIdsRef.current[pane]) return;
          const mapped: FileEntry[] = (res.entries || []).map((it: SFTPFileInfo) => ({
            name: it.name,
            path: it.path,
            isDir: it.isDir,
            size: it.size || 0,
            permissions: it.mode || (it.isDir ? 'drwxr-xr-x' : '-rw-r--r--'),
            modTime: it.modTime
              ? new Date(it.modTime).toLocaleDateString('ru-RU', { month: 'short', day: 'numeric' })
              : '',
          }));
          setPane((prev) => ({ ...prev, entries: mapped, path: res.path || dirPath }));
        }
      } catch (err: any) {
        if (currentReqId === reqIdsRef.current[pane]) {
          showToast(`Ошибка загрузки ${pane === 'left' ? 'слева' : 'справа'}: ${err.message}`);
        }
      } finally {
        if (currentReqId === reqIdsRef.current[pane]) {
          setPane((prev) => ({ ...prev, loading: false }));
        }
      }
    },
    [activeRootId, workspaces, hosts, showToast]
  );

  useEffect(() => {
    if (!isOpen) return;
    const startHost = initialHost?.id || hosts[0]?.id || 'local';
    const startPath = initialPath || (startHost === 'local' ? '' : '/etc');
    setLeft((prev) => ({ ...prev, hostId: startHost, path: startPath, selectedName: null }));
    setRight((prev) => ({ ...prev, hostId: '__picker__', selectedName: null }));
    loadDirectory('left', startPath, startHost);
  }, [isOpen, initialHost, initialPath]);

  const changePaneHost = useCallback(
    (pane: PaneSide, newHostId: string) => {
      const setPane = pane === 'left' ? setLeft : setRight;
      if (newHostId === '__picker__') {
        setPane((prev) => ({ ...prev, hostId: '__picker__', selectedName: null }));
        return;
      }
      const nextPath = newHostId === 'local' ? '' : '/etc';
      setPane((prev) => ({ ...prev, hostId: newHostId, path: nextPath }));
      loadDirectory(pane, nextPath, newHostId);
    },
    [loadDirectory]
  );

  const navigatePane = useCallback(
    (pane: PaneSide, targetPath: string) => {
      const state = pane === 'left' ? left : right;
      let resolved = targetPath;
      if (targetPath === '..') {
        resolved = resolveSafeParentDir(state.path, state.hostId === 'local');
      } else if (targetPath === '/') {
        resolved = state.hostId === 'local' ? '' : '/';
      } else if (targetPath === '~') {
        resolved = state.hostId === 'local' ? '' : '~';
      }
      loadDirectory(pane, resolved, state.hostId);
    },
    [left, right, loadDirectory]
  );

  const transferFile = useCallback(
    async (sourcePane: PaneSide, item: FileEntry, isMove: boolean = false) => {
      const src = sourcePane === 'left' ? left : right;
      const dst = sourcePane === 'left' ? right : left;
      const destPane: PaneSide = sourcePane === 'left' ? 'right' : 'left';

      if (dst.hostId === '__picker__') {
        showToast('Сначала выберите целевой хост в противоположной панели!');
        return;
      }
      if (item.isDir) {
        showToast('Передача целых каталогов через Drag-and-Drop в процессе расширения');
        return;
      }
      if (/\.(png|jpe?g|gif|ico|webp|zip|tar|gz|bz2|7z|pdf|exe|bin|iso|woff2?|wasm|so|dll|dylib)$/i.test(item.name)) {
        showToast(`Передача бинарного файла "${item.name}" через текстовый буфер не поддерживается.`);
        return;
      }

      setStatusText(`Передача файла "${item.name}"...`);
      try {
        let content = '';
        if (src.hostId === 'local') {
          const root = activeRootId || workspaces[0]?.id || '';
          const fileData = await api.getFile(item.path, root);
          content = fileData.content || '';
        } else {
          const srcHost = hosts.find((h) => h.id === src.hostId);
          if (!srcHost) throw new Error('Исходный хост не найден');
          const res = await api.sftpRead({ ...toSftpHostPayload(srcHost), path: item.path });
          content = res.content || '';
        }

        const destPath = joinSafePath(dst.path, item.name);
        if (dst.hostId === 'local') {
          const root = activeRootId || workspaces[0]?.id || '';
          await api.saveFile(destPath, content, false, true, root);
        } else {
          const destHost = hosts.find((h) => h.id === dst.hostId);
          if (!destHost) throw new Error('Целевой хост не найден');
          await api.sftpWrite({ ...toSftpHostPayload(destHost), path: destPath, content });
        }

        if (isMove) {
          if (src.hostId === 'local') {
            const root = activeRootId || workspaces[0]?.id || '';
            await api.deleteItem(item.path, root);
          } else {
            const srcHost = hosts.find((h) => h.id === src.hostId);
            if (srcHost) {
              await api.sftpDelete({ ...toSftpHostPayload(srcHost), path: item.path, isDir: item.isDir });
            }
          }
          loadDirectory(sourcePane, src.path, src.hostId);
        }

        loadDirectory(destPane, dst.path, dst.hostId);
        setStatusText(`Файл "${item.name}" успешно передан.`);
        showToast(`Файл "${item.name}" скопирован.`);
      } catch (err: any) {
        showToast(`Ошибка передачи: ${err.message}`);
        setStatusText(`Ошибка передачи: ${err.message}`);
      }
    },
    [left, right, activeRootId, workspaces, hosts, showToast, loadDirectory]
  );

  const handleCreateFolder = useCallback(
    async (pane: PaneSide) => {
      const state = pane === 'left' ? left : right;
      if (state.hostId === '__picker__') return;
      const name = await openPromptDialog({
        title: 'Новая папка',
        label: newFolderPrompt || 'Введите имя новой папки:',
        confirmText: 'Создать',
        cancelText: 'Отмена',
      });
      if (!name?.trim()) return;

      let target: string;
      try {
        target = joinSafePath(state.path, name.trim());
      } catch (err: any) {
        showToast(err.message);
        return;
      }

      try {
        if (state.hostId === 'local') {
          const root = activeRootId || workspaces[0]?.id || '';
          await api.createItem(target, true, root);
        } else {
          const host = hosts.find((h) => h.id === state.hostId);
          if (!host) return;
          await api.sftpMkdir({ ...toSftpHostPayload(host), path: target });
        }
        showToast(`Папка "${name.trim()}" создана.`);
        loadDirectory(pane, state.path, state.hostId);
      } catch (err: any) {
        showToast(`Ошибка создания папки: ${err.message}`);
      }
    },
    [left, right, newFolderPrompt, activeRootId, workspaces, hosts, showToast, loadDirectory]
  );

  const handleDelete = useCallback(
    async (pane: PaneSide, targetItem?: FileEntry) => {
      const state = pane === 'left' ? left : right;
      const item = targetItem || state.entries.find((e) => e.name === state.selectedName);
      if (!item || state.hostId === '__picker__') {
        showToast('Выберите элемент для удаления (F8)');
        return;
      }

      if (
        !(await openConfirmDialog({
          title: 'Удаление',
          message: `Удалить ${item.isDir ? 'папку' : 'файл'} "${item.name}"?`,
          confirmText: 'Удалить',
          cancelText: 'Отмена',
          variant: 'danger',
        }))
      ) {
        return;
      }

      try {
        if (state.hostId === 'local') {
          const root = activeRootId || workspaces[0]?.id || '';
          await api.deleteItem(item.path, root);
        } else {
          const host = hosts.find((h) => h.id === state.hostId);
          if (!host) return;
          await api.sftpDelete({ ...toSftpHostPayload(host), path: item.path, isDir: item.isDir });
        }
        showToast(`"${item.name}" удален.`);
        loadDirectory(pane, state.path, state.hostId);
      } catch (err: any) {
        showToast(`Ошибка удаления: ${err.message}`);
      }
    },
    [left, right, activeRootId, workspaces, hosts, showToast, loadDirectory]
  );

  const handleRename = useCallback(
    async (pane: PaneSide, item: FileEntry) => {
      const state = pane === 'left' ? left : right;
      if (state.hostId === '__picker__') return;
      const newName = await openPromptDialog({
        title: 'Переименовать',
        label: 'Новое имя:',
        defaultValue: item.name,
        confirmText: 'Переименовать',
        cancelText: 'Отмена',
      });
      if (!newName?.trim() || newName.trim() === item.name) return;

      let newPath: string;
      try {
        const parentDir = resolveSafeParentDir(item.path, state.hostId === 'local');
        newPath = joinSafePath(parentDir, newName.trim());
      } catch (err: any) {
        showToast(err.message);
        return;
      }

      try {
        if (state.hostId === 'local') {
          const root = activeRootId || workspaces[0]?.id || '';
          await api.renameItem(item.path, newPath, root);
        } else {
          const host = hosts.find((h) => h.id === state.hostId);
          if (!host) return;
          await api.sftpRename({ ...toSftpHostPayload(host), path: item.path, newPath });
        }
        showToast(`Переименовано в "${newName.trim()}".`);
        loadDirectory(pane, state.path, state.hostId);
      } catch (err: any) {
        showToast(`Ошибка переименования: ${err.message}`);
      }
    },
    [left, right, activeRootId, workspaces, hosts, showToast, loadDirectory]
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (contextMenuState) {
          setContextMenuState(null);
          return;
        }
        onClose();
        return;
      }

      const targetTag = (e.target as HTMLElement)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') return;

      const activeState = activePane === 'left' ? left : right;
      const activeItem = activeState.entries.find((f) => f.name === activeState.selectedName);

      if (e.key === 'F2' && activeItem) {
        e.preventDefault();
        handleRename(activePane, activeItem);
      } else if (e.key === 'F5') {
        e.preventDefault();
        if (activeItem) transferFile(activePane, activeItem, false);
        else showToast('Выберите файл для копирования (F5)');
      } else if (e.key === 'F6') {
        e.preventDefault();
        if (activeItem) transferFile(activePane, activeItem, true);
        else showToast('Выберите файл для перемещения (F6)');
      } else if (e.key === 'F7') {
        e.preventDefault();
        handleCreateFolder(activePane);
      } else if (e.key === 'F8') {
        e.preventDefault();
        handleDelete(activePane);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activePane, left, right, contextMenuState, onClose, transferFile, handleCreateFolder, handleDelete, handleRename, showToast]);

  return {
    hosts,
    left,
    right,
    setLeft,
    setRight,
    activePane,
    setActivePane,
    statusText,
    toastMessage,
    draggedItem,
    setDraggedItem,
    dragOverPane,
    setDragOverPane,
    contextMenuState,
    setContextMenuState,
    showToast,
    loadDirectory,
    changePaneHost,
    navigatePane,
    transferFile,
    handleCreateFolder,
    handleDelete,
    handleRename,
  };
}
