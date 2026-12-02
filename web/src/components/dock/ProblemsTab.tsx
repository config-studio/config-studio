import React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { GuardValidationResult } from '../../types';
import { Badge, EmptyState, List, ListItem, ScrollArea } from '../ui';

export interface ProblemsTabProps {
  guardResult: GuardValidationResult | null;
  onJumpToLine?: (line: number, col: number) => void;
  emptyText?: string;
}

export const ProblemsTab: React.FC<ProblemsTabProps> = ({
  guardResult,
  onJumpToLine,
  emptyText = 'Проблем не обнаружено',
}) => {
  if (!guardResult || !guardResult.issues || guardResult.issues.length === 0) {
    return (
      <div className="py-6">
        <EmptyState
          icon={<CheckCircle2 size={24} className="text-emerald-500" />}
          title={emptyText}
        />
      </div>
    );
  }

  return (
    <div className="p-2">
      <List variant="cards" dense>
        {guardResult.issues.map((iss, idx) => (
          <ListItem
            key={idx}
            interactive
            onClick={() => onJumpToLine?.(iss.line, iss.column)}
            tone={iss.severity === 'critical' ? 'error' : 'warning'}
            leading={
              <AlertCircle
                size={15}
                className={
                  iss.severity === 'critical'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-amber-600 dark:text-amber-400'
                }
              />
            }
            title={<span className="whitespace-normal">{iss.message}</span>}
            badges={
              <Badge
                variant={iss.severity === 'critical' ? 'error' : 'warning'}
                size="xs"
                className="font-mono font-medium"
              >
                {iss.file}:{iss.line}:{iss.column}
              </Badge>
            }
            footer={
              iss.snippet ? (
                <ScrollArea
                  orientation="horizontal"
                  className={`rounded-lg border shadow-2xs ${
                    iss.severity === 'critical'
                      ? 'bg-white/95 text-slate-800 border-rose-200/80 dark:bg-black/50 dark:text-slate-200 dark:border-rose-900/40'
                      : 'bg-white/95 text-slate-800 border-amber-200/80 dark:bg-black/50 dark:text-slate-200 dark:border-amber-900/40'
                  }`}
                >
                  <pre className="text-[11px] font-mono leading-relaxed p-2.5 select-text">
                    {iss.snippet.split('\n').map((line, lIdx) => {
                      const isTarget = line.startsWith('>');
                      return (
                        <div
                          key={lIdx}
                          className={
                            isTarget
                              ? 'bg-rose-500/15 text-rose-900 dark:text-rose-200 font-bold px-1.5 py-0.5 rounded -mx-1 border-l-2 border-rose-500'
                              : 'text-slate-600 dark:text-gray-400'
                          }
                        >
                          {line}
                        </div>
                      );
                    })}
                  </pre>
                </ScrollArea>
              ) : undefined
            }
          />
        ))}
      </List>
    </div>
  );
};
