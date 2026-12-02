import React from 'react';
import { SearchInput } from './SearchInput';
import { PillTabs, PillTabItem } from './PillTabs';

export interface FilterBarProps {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  onSearchClear?: () => void;
  searchPlaceholder?: string;
  tabs?: PillTabItem[];
  activeTabId?: string;
  onTabChange?: (id: string) => void;
  countText?: React.ReactNode;
  leftSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
  className?: string;
}

/**
 * Composite filter toolbar combining SearchInput, filter PillTabs,
 * optional result counter, and custom left/right action slots.
 */
export const FilterBar: React.FC<FilterBarProps> = ({
  searchValue,
  onSearchChange,
  onSearchClear,
  searchPlaceholder = 'Поиск...',
  tabs,
  activeTabId,
  onTabChange,
  countText,
  leftSlot,
  rightSlot,
  className = '',
}) => {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-2.5 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
        {onSearchChange && (
          <SearchInput
            value={searchValue ?? ''}
            onChange={onSearchChange}
            onClear={onSearchClear}
            placeholder={searchPlaceholder}
            className="flex-1 sm:flex-initial sm:min-w-[210px] sm:max-w-xs"
          />
        )}

        {tabs && tabs.length > 0 && onTabChange && (
          <PillTabs
            items={tabs}
            activeId={activeTabId ?? tabs[0].id}
            onChange={onTabChange}
            variant="filters"
            size="sm"
          />
        )}

        {leftSlot}
      </div>

      {(countText !== undefined && countText !== null) || rightSlot ? (
        <div className="flex items-center gap-2 shrink-0">
          {countText !== undefined && countText !== null && (
            <span className="text-[11px] font-mono text-[var(--text-muted)] px-2 py-0.5 rounded-lg bg-black/5 dark:bg-white/5 border border-base-border">
              {countText}
            </span>
          )}
          {rightSlot}
        </div>
      ) : null}
    </div>
  );
};

FilterBar.displayName = 'FilterBar';
