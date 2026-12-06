export type PaneSide = 'left' | 'right';

export interface FileEntry {
  name: string;
  path: string;
  isDir: boolean;
  size: number;
  permissions?: string;
  modTime?: string;
}

export interface PaneState {
  hostId: string;
  path: string;
  entries: FileEntry[];
  loading: boolean;
  filter: string;
  selectedName: string | null;
}

export interface DualPaneContextMenuState {
  x: number;
  y: number;
  pane: PaneSide;
  entry?: FileEntry;
}
