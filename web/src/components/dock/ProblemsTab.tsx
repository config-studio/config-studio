import React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { GuardValidationResult } from '../../types';
import { Badge, EmptyState, List, ListItem, CodeBlock } from '@config-studio/ui';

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
                <div onClick={(e) => e.stopPropagation()}>
                  <CodeBlock
                    code={iss.snippet}
                    highlightPrefix=">"
                    variant={iss.severity === 'critical' ? 'error' : 'warning'}
                    copyable={false}
                    maxHeight="11rem"
                  />
                </div>
              ) : undefined
            }
          />
        ))}
      </List>
    </div>
  );
};
