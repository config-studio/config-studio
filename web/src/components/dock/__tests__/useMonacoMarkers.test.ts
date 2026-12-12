import { describe, it, expect, vi, beforeEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
import {
  mapMonacoMarkersToGuardIssues,
  mergeGuardResults,
  useMonacoMarkers,
} from '../useMonacoMarkers';
import { pluginManager } from '../../../services/pluginLoader';

describe('useMonacoMarkers helpers', () => {
  it('maps Monaco Error and Warning markers to GuardIssue and skips Info/Hint', () => {
    const issues = mapMonacoMarkersToGuardIssues(
      [
        {
          severity: 8,
          startLineNumber: 12,
          startColumn: 5,
          message: 'Unclosed tag <div>',
          owner: 'web-devkit-dom-linter',
          code: 'unclosed-tag',
        },
        {
          severity: 4,
          startLineNumber: 20,
          startColumn: 1,
          message: 'Deprecated <center> tag',
          owner: 'web-devkit-dom-linter',
        },
        {
          severity: 2,
          startLineNumber: 3,
          startColumn: 1,
          message: 'Info note',
          owner: 'monaco',
        },
        {
          severity: 1,
          startLineNumber: 4,
          startColumn: 1,
          message: 'Hint note',
          owner: 'monaco',
        },
      ],
      'index.html',
      { Error: 8, Warning: 4 }
    );

    expect(issues).toHaveLength(2);
    expect(issues[0]).toEqual({
      file: 'index.html',
      severity: 'critical',
      line: 12,
      column: 5,
      message: 'Unclosed tag <div>',
      rule: 'unclosed-tag',
      source: 'web-devkit-dom-linter',
    });
    expect(issues[1]).toEqual({
      file: 'index.html',
      severity: 'warning',
      line: 20,
      column: 1,
      message: 'Deprecated <center> tag',
      rule: 'web-devkit-dom-linter',
      source: 'web-devkit-dom-linter',
    });
  });

  it('merges guardResult and monacoIssues with deduplication and works when guardResult is null', () => {
    const monacoOnly = mergeGuardResults(null, [
      {
        file: 'index.html',
        severity: 'warning',
        line: 5,
        column: 2,
        message: 'Duplicate warning',
        rule: 'lint',
        source: 'web-devkit-dom-linter',
      },
    ]);
    expect(monacoOnly).not.toBeNull();
    expect(monacoOnly?.valid).toBe(true);
    expect(monacoOnly?.issues).toHaveLength(1);

    const merged = mergeGuardResults(
      {
        valid: false,
        isGuarded: true,
        issues: [
          {
            file: 'test.yaml',
            severity: 'critical',
            line: 5,
            column: 2,
            message: 'Duplicate warning',
            rule: 'guard',
          },
        ],
      },
      [
        {
          file: 'test.yaml',
          severity: 'warning',
          line: 5,
          column: 2,
          message: 'Duplicate warning',
          rule: 'lint',
          source: 'monaco',
        },
        {
          file: 'test.yaml',
          severity: 'warning',
          line: 8,
          column: 1,
          message: 'Extra lint warning',
          rule: 'lint',
          source: 'web-devkit-dom-linter',
        },
      ]
    );

    expect(merged?.issues).toHaveLength(2);
    expect(merged?.issues[1].source).toBe('web-devkit-dom-linter');
  });
});

describe('useMonacoMarkers hook', () => {
  beforeEach(() => {
    pluginManager.monacoInstance = null;
    pluginManager.editorInstance = null;
  });

  it('subscribes to Monaco markers even when setMonacoInstances runs after mount', async () => {
    let latestIssues: any[] = [];
    function Harness({ file }: { file: any }) {
      latestIssues = useMonacoMarkers(file);
      return React.createElement('div', null, String(latestIssues.length));
    }

    const container = document.createElement('div');
    const root = createRoot(container);
    const activeFile = {
      name: 'index.html',
      path: 'index.html',
      content: '<div>',
      originalContent: '<div>',
      language: 'html',
    };

    await act(async () => {
      root.render(React.createElement(Harness, { file: activeFile }));
    });
    expect(latestIssues).toHaveLength(0);

    let markerListener: ((uris: any[]) => void) | null = null;
    let currentMarkers: any[] = [
      {
        severity: 4,
        startLineNumber: 1,
        startColumn: 1,
        message: 'Unclosed <div>',
        owner: 'web-devkit-dom-linter',
      },
    ];

    const fakeUri = { toString: () => 'inmemory://model/1' };
    const fakeMonaco = {
      MarkerSeverity: { Error: 8, Warning: 4, Info: 2, Hint: 1 },
      editor: {
        getModelMarkers: vi.fn(() => currentMarkers),
        onDidChangeMarkers: vi.fn((cb: (uris: any[]) => void) => {
          markerListener = cb;
          return { dispose: vi.fn() };
        }),
      },
    };
    const fakeEditor = {
      getModel: () => ({ uri: fakeUri }),
      onDidChangeModel: vi.fn(() => ({ dispose: vi.fn() })),
    };

    await act(async () => {
      pluginManager.setMonacoInstances(fakeMonaco, fakeEditor);
    });

    expect(latestIssues).toHaveLength(1);
    expect(latestIssues[0].message).toBe('Unclosed <div>');

    currentMarkers = [];
    await act(async () => {
      markerListener?.([fakeUri]);
    });
    expect(latestIssues).toHaveLength(0);

    await act(async () => {
      root.unmount();
    });
  });
});
