export const DIR_RENDER_BATCH = 300;

export interface TreeLikeItem {
  name: string;
  path: string;
  isDir: boolean;
}

/**
 * Sorts directory items placing directories first, then lexicographically by name.
 */
export function sortTreeItems<T extends TreeLikeItem>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  });
}

/**
 * Filters hidden dotfiles when showHidden is false and slices to renderLimit.
 */
export function filterAndBatchTreeItems<T extends TreeLikeItem>(
  items: T[],
  showHidden: boolean,
  renderLimit: number = DIR_RENDER_BATCH
): { visible: T[]; totalCount: number; hasMore: boolean } {
  const filtered = showHidden ? items : items.filter((item) => !item.name.startsWith('.'));
  const visible = filtered.slice(0, renderLimit);
  return {
    visible,
    totalCount: filtered.length,
    hasMore: filtered.length > renderLimit,
  };
}
