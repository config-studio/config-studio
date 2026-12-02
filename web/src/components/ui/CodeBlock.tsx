import React from 'react';
import { ScrollArea } from './ScrollArea';
import { CopyButton } from './CopyButton';

export type CodeBlockVariant = 'default' | 'error' | 'warning';

export interface CodeBlockProps {
  code: string;
  title?: React.ReactNode;
  language?: string;
  copyable?: boolean;
  wrap?: boolean;
  maxHeight?: string | number;
  showLineNumbers?: boolean;
  highlightPrefix?: string;
  variant?: CodeBlockVariant;
  headerActions?: React.ReactNode;
  className?: string;
}

const variantContainerClasses: Record<CodeBlockVariant, string> = {
  default: 'bg-gray-50 dark:bg-black/40 border-base-border text-slate-800 dark:text-slate-200',
  error: 'bg-white/95 dark:bg-black/50 border-rose-200 dark:border-rose-900/40 text-slate-800 dark:text-slate-200',
  warning: 'bg-white/95 dark:bg-black/50 border-amber-200 dark:border-amber-900/40 text-slate-800 dark:text-slate-200',
};

/**
 * Static code/snippet/output viewer with ScrollArea scrolling, optional header,
 * line numbers, highlight-prefix markers, and built-in CopyButton.
 */
export const CodeBlock: React.FC<CodeBlockProps> = ({
  code,
  title,
  language,
  copyable = true,
  wrap = false,
  maxHeight = '16rem',
  showLineNumbers = false,
  highlightPrefix,
  variant = 'default',
  headerActions,
  className = '',
}) => {
  const hasHeader = Boolean(title || language || headerActions);
  const lines = code.split('\n');

  return (
    <div className={`relative rounded-xl border overflow-hidden shadow-2xs ${variantContainerClasses[variant]} ${className}`}>
      {hasHeader && (
        <div className="px-3 py-1.5 border-b border-base-border/70 bg-black/5 dark:bg-white/5 flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2 min-w-0">
            {title && <span className="font-semibold text-[var(--text-primary)] truncate">{title}</span>}
            {language && (
              <span className="px-1.5 py-0.2 rounded bg-black/10 dark:bg-white/10 font-mono text-[10px] uppercase text-[var(--text-muted)] shrink-0">
                {language}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {headerActions}
            {copyable && <CopyButton value={code} size="xs" />}
          </div>
        </div>
      )}

      {!hasHeader && copyable && (
        <div className="absolute top-1.5 right-1.5 z-10">
          <CopyButton value={code} size="xs" iconVariant="secondary" />
        </div>
      )}

      <ScrollArea orientation={wrap ? 'vertical' : 'both'} maxHeight={maxHeight}>
        <pre
          className={`p-3 text-[11px] font-mono leading-relaxed select-text ${
            !hasHeader && copyable ? 'pr-10' : ''
          } ${wrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'}`}
        >
          {highlightPrefix || showLineNumbers
            ? lines.map((line, idx) => {
                const isHighlighted = Boolean(highlightPrefix && line.startsWith(highlightPrefix));
                return (
                  <div
                    key={idx}
                    className={`flex gap-3 ${
                      isHighlighted
                        ? 'bg-rose-500/15 text-rose-900 dark:text-rose-200 font-bold px-1.5 py-0.5 rounded -mx-1 border-l-2 border-rose-500'
                        : ''
                    }`}
                  >
                    {showLineNumbers && (
                      <span className="select-none text-[var(--text-muted)] opacity-60 w-7 text-right shrink-0">
                        {idx + 1}
                      </span>
                    )}
                    <span className="flex-1 min-w-0">{line || ' '}</span>
                  </div>
                );
              })
            : code}
        </pre>
      </ScrollArea>
    </div>
  );
};

CodeBlock.displayName = 'CodeBlock';
