import { describe, it, expect } from 'vitest';
import { DIR_RENDER_BATCH, filterAndBatchTreeItems, sortTreeItems } from '../treeOperations';

describe('treeOperations', () => {
  it('sorts directories before files alphabetically', () => {
    const items = [
      { name: 'z.conf', path: 'z.conf', isDir: false },
      { name: 'alpha', path: 'alpha', isDir: true },
      { name: 'a.conf', path: 'a.conf', isDir: false },
      { name: 'beta', path: 'beta', isDir: true },
    ];
    expect(sortTreeItems(items).map((i) => i.name)).toEqual(['alpha', 'beta', 'a.conf', 'z.conf']);
  });

  it('filters hidden files and batches results', () => {
    const items = [
      { name: '.env', path: '.env', isDir: false },
      { name: 'app.yaml', path: 'app.yaml', isDir: false },
      { name: 'nginx.conf', path: 'nginx.conf', isDir: false },
    ];
    const hiddenExcluded = filterAndBatchTreeItems(items, false, 1);
    expect(hiddenExcluded.totalCount).toBe(2);
    expect(hiddenExcluded.visible.map((i) => i.name)).toEqual(['app.yaml']);
    expect(hiddenExcluded.hasMore).toBe(true);
    expect(DIR_RENDER_BATCH).toBe(300);
  });
});
