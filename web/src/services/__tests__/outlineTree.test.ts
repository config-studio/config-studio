import { describe, it, expect } from 'vitest';
import { OutlineNode } from '../../types';
import { collectParentOutlineIds, findMatchingOutlineNodes } from '../outlineTree';

const sampleOutline: OutlineNode[] = [
  {
    id: 'server-1',
    label: 'server',
    type: 'object',
    line: 1,
    children: [
      { id: 'port-1', label: 'port', type: 'number', value: '8080', line: 2 },
      { id: 'host-1', label: 'host', type: 'string', value: '127.0.0.1', line: 3 },
    ],
  },
  {
    id: 'logging-1',
    label: 'logging',
    type: 'object',
    line: 5,
  },
];

describe('outlineTree', () => {
  it('finds matching nodes by label or value case-insensitively', () => {
    expect(findMatchingOutlineNodes(sampleOutline, '')).toHaveLength(0);
    expect(findMatchingOutlineNodes(sampleOutline, '8080').map((n) => n.id)).toEqual(['port-1']);
    expect(findMatchingOutlineNodes(sampleOutline, 'LOG').map((n) => n.id)).toEqual(['logging-1']);
  });

  it('collects only parent node IDs that have children', () => {
    const parents = collectParentOutlineIds(sampleOutline);
    expect(Array.from(parents)).toEqual(['server-1']);
  });
});
