import { OutlineNode } from '../types';

/**
 * Traverses an outline AST and returns all nodes matching the search query
 * by label, name, or scalar value.
 */
export function findMatchingOutlineNodes(outline: OutlineNode[], query: string): OutlineNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const matches: OutlineNode[] = [];
  function traverse(node: OutlineNode) {
    const nodeText = (node.label || (node as { name?: string }).name || '').toLowerCase();
    const matchLabel = nodeText.includes(q);
    const matchVal = node.value ? node.value.toLowerCase().includes(q) : false;
    if (matchLabel || matchVal) {
      matches.push(node);
    }
    if (node.children) {
      node.children.forEach(traverse);
    }
  }

  outline.forEach(traverse);
  return matches;
}

/**
 * Collects IDs of all parent outline nodes that have children.
 */
export function collectParentOutlineIds(outline: OutlineNode[]): Set<string> {
  const parentIds = new Set<string>();
  function collect(nodes: OutlineNode[]) {
    for (const n of nodes) {
      if (n.children && n.children.length > 0) {
        parentIds.add(n.id);
        collect(n.children);
      }
    }
  }
  collect(outline);
  return parentIds;
}
