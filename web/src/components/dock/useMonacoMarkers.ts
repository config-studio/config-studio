import { useEffect, useState } from 'react';
import { GuardIssue, GuardValidationResult, OpenFile } from '../../types';
import { pluginManager } from '../../services/pluginLoader';

export interface MonacoMarkerLike {
  severity?: number;
  startLineNumber?: number;
  startColumn?: number;
  message?: string;
  owner?: string;
  code?: string | { value?: string };
}

export function mapMonacoMarkersToGuardIssues(
  markers: MonacoMarkerLike[],
  fileName: string,
  severityEnum?: { Error?: number; Warning?: number }
): GuardIssue[] {
  const errorCode = severityEnum?.Error ?? 8;
  const warnCode = severityEnum?.Warning ?? 4;
  const issues: GuardIssue[] = [];

  for (const m of markers || []) {
    let severity: GuardIssue['severity'] | null = null;
    if (m.severity === errorCode) {
      severity = 'critical';
    } else if (m.severity === warnCode) {
      severity = 'warning';
    }
    if (!severity || !m.message) continue;

    const rule =
      typeof m.code === 'string'
        ? m.code
        : m.code?.value || m.owner || 'monaco';

    issues.push({
      file: fileName,
      severity,
      line: m.startLineNumber || 1,
      column: m.startColumn || 1,
      message: m.message,
      rule,
      source: m.owner || undefined,
    });
  }

  return issues;
}

export function mergeGuardResults(
  guardResult: GuardValidationResult | null,
  monacoIssues: GuardIssue[]
): GuardValidationResult | null {
  const baseIssues = guardResult?.issues || [];
  if (baseIssues.length === 0 && monacoIssues.length === 0) {
    return guardResult;
  }

  const seen = new Set<string>();
  const merged: GuardIssue[] = [];

  for (const iss of [...baseIssues, ...monacoIssues]) {
    const key = `${iss.line}:${iss.column}:${iss.message}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(iss);
  }

  const hasCritical = merged.some((i) => i.severity === 'critical');
  return {
    valid: guardResult ? guardResult.valid && !hasCritical : !hasCritical,
    isGuarded: guardResult?.isGuarded ?? false,
    issues: merged,
  };
}

export function useMonacoMarkers(currentFile: OpenFile | null): GuardIssue[] {
  const [issues, setIssues] = useState<GuardIssue[]>([]);

  useEffect(() => {
    if (!currentFile) {
      setIssues([]);
      return;
    }

    let markersSub: { dispose?: () => void } | null = null;
    let modelSub: { dispose?: () => void } | null = null;
    let attachedMonaco: any = null;
    let attachedEditor: any = null;

    const syncMarkers = () => {
      const monaco = pluginManager.monacoInstance;
      const editor = pluginManager.editorInstance;
      const model = editor?.getModel?.();
      if (!monaco?.editor || !model?.uri) {
        setIssues((prev) => (prev.length === 0 ? prev : []));
        return;
      }

      const rawMarkers = monaco.editor.getModelMarkers?.({ resource: model.uri }) || [];
      const next = mapMonacoMarkersToGuardIssues(
        rawMarkers,
        currentFile.name || '',
        monaco.MarkerSeverity
      );
      setIssues((prev) => {
        if (
          prev.length === next.length &&
          prev.every(
            (p, idx) =>
              p.line === next[idx].line &&
              p.column === next[idx].column &&
              p.severity === next[idx].severity &&
              p.message === next[idx].message &&
              p.source === next[idx].source &&
              p.file === next[idx].file
          )
        ) {
          return prev;
        }
        return next;
      });
    };

    const ensureListeners = () => {
      const monaco = pluginManager.monacoInstance;
      const editor = pluginManager.editorInstance;

      if (monaco !== attachedMonaco) {
        markersSub?.dispose?.();
        markersSub = null;
        attachedMonaco = monaco;
        if (monaco?.editor?.onDidChangeMarkers) {
          markersSub = monaco.editor.onDidChangeMarkers((uris: any[]) => {
            const activeUri = pluginManager.editorInstance?.getModel?.()?.uri?.toString?.();
            if (!uris || uris.length === 0 || !activeUri || uris.some((u) => u?.toString?.() === activeUri)) {
              syncMarkers();
            }
          });
        }
      }

      if (editor !== attachedEditor) {
        modelSub?.dispose?.();
        modelSub = null;
        attachedEditor = editor;
        if (editor?.onDidChangeModel) {
          modelSub = editor.onDidChangeModel(() => {
            syncMarkers();
          });
        }
      }

      syncMarkers();
    };

    const unsubscribePlugins = pluginManager.subscribe(() => {
      ensureListeners();
    });

    ensureListeners();

    return () => {
      unsubscribePlugins();
      markersSub?.dispose?.();
      modelSub?.dispose?.();
    };
  }, [currentFile?.name, currentFile?.path, currentFile?.language]);

  return issues;
}
