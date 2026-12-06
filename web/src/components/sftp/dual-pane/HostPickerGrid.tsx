import React from 'react';
import { Server, Laptop } from 'lucide-react';
import { SSHHost } from '../../../types';
import { ScrollArea } from '@config-studio/ui';

interface HostPickerGridProps {
  hosts: SSHHost[];
  filter: string;
  onFilterChange: (val: string) => void;
  onSelectLocal: () => void;
  onSelectHost: (hostId: string) => void;
}

export const HostPickerGrid: React.FC<HostPickerGridProps> = ({
  hosts,
  filter,
  onFilterChange,
  onSelectLocal,
  onSelectHost,
}) => {
  return (
    <ScrollArea
      orientation="vertical"
      className="flex-1 min-h-0"
      contentClassName="flex flex-col items-center justify-start p-6"
    >
      <div className="w-12 h-12 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent mb-2.5">
        <Server className="w-6 h-6" />
      </div>
      <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-1">
        Выберите хост
      </h3>
      <p className="text-gray-500 dark:text-gray-400 text-xs mb-4 text-center max-w-xs">
        Выберите хост, чтобы просмотреть и передавать файлы
      </p>

      <div className="w-full max-w-sm mb-3">
        <input
          type="text"
          value={filter}
          onChange={(e) => onFilterChange(e.target.value)}
          placeholder="Поиск хостов..."
          className="w-full px-3 py-2 rounded-xl bg-base border border-base-border text-xs text-gray-800 dark:text-gray-200 placeholder-gray-500 focus:outline-none focus:border-accent transition shadow-inner"
        />
      </div>

      <div className="w-full max-w-sm space-y-1.5">
        {(!filter || 'локальный пк воркспейс'.includes(filter.toLowerCase())) && (
          <div
            onClick={onSelectLocal}
            className="p-2.5 rounded-xl bg-base-surface hover:bg-black/5 dark:hover:bg-white/5 border border-base-border hover:border-accent/50 transition cursor-pointer flex items-center justify-between group active:scale-[0.99]"
          >
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center shrink-0">
                <Laptop className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-gray-800 dark:text-gray-200 group-hover:text-accent truncate">
                  Локальный ПК
                </div>
                <div className="text-[10px] text-gray-400 font-mono truncate">
                  Текущий рабочий каталог
                </div>
              </div>
            </div>
            <span className="text-[10px] font-semibold text-accent opacity-0 group-hover:opacity-100 transition">
              Выбрать ➔
            </span>
          </div>
        )}

        {hosts
          .filter(
            (h) =>
              !filter ||
              h.name.toLowerCase().includes(filter.toLowerCase()) ||
              h.host.toLowerCase().includes(filter.toLowerCase())
          )
          .map((h) => (
            <div
              key={h.id}
              onClick={() => onSelectHost(h.id)}
              className="p-2.5 rounded-xl bg-base-surface hover:bg-black/5 dark:hover:bg-white/5 border border-base-border hover:border-accent/50 transition cursor-pointer flex items-center justify-between group active:scale-[0.99]"
            >
              <div className="flex items-center space-x-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-accent/10 text-accent border border-accent/20 flex items-center justify-center shrink-0">
                  <Server className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-gray-800 dark:text-gray-200 group-hover:text-accent truncate flex items-center gap-1.5">
                    {h.name}
                    <span className="text-[9px] px-1 py-0.2 rounded bg-accent/10 text-accent font-mono">
                      {(h.authType || 'ssh').toUpperCase()}
                    </span>
                  </div>
                  <div className="text-[10px] text-gray-400 font-mono truncate">
                    {h.user || 'root'}@{h.host}:{h.port || 22}
                  </div>
                </div>
              </div>
              <span className="text-[10px] font-semibold text-accent opacity-0 group-hover:opacity-100 transition">
                Выбрать ➔
              </span>
            </div>
          ))}
      </div>
    </ScrollArea>
  );
};
