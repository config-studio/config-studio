import React, { Suspense, lazy } from 'react';
import { RefreshCw } from 'lucide-react';
import { SSHHost } from '../../types';
import { TerminalHostLauncher } from '../terminal/TerminalHostLauncher';
import type { XTerminalHandle } from '../terminal/XTerminal';
import type { TerminalSession } from './useTerminalSessions';

const XTerminal = lazy(() => import('../terminal/XTerminal'));

interface TerminalDockTabProps {
  sshHosts: SSHHost[];
  sessions: TerminalSession[];
  activeSessionId: string;
  isActivePanel: boolean;
  accentColor: string;
  themeMode?: 'dark' | 'light';
  termRefs: React.MutableRefObject<Record<string, XTerminalHandle | null>>;
  onSelectHost: (host: SSHHost) => void;
  onAddHost: () => void;
  onEditHost: (host: SSHHost) => void;
  onDeleteHost: (host: SSHHost) => void;
  onSessionStatusChange: (sessionId: string, status: TerminalSession['status'], error?: string) => void;
  onCloseSession: (sessionId: string) => void;
}

export const TerminalDockTab: React.FC<TerminalDockTabProps> = ({
  sshHosts,
  sessions,
  activeSessionId,
  isActivePanel,
  accentColor,
  themeMode,
  termRefs,
  onSelectHost,
  onAddHost,
  onEditHost,
  onDeleteHost,
  onSessionStatusChange,
  onCloseSession,
}) => {
  return (
    <div className="h-full w-full bg-base flex flex-col overflow-hidden relative">
      <div className={`h-full w-full ${activeSessionId === 'launcher' ? 'block' : 'hidden'}`}>
        <TerminalHostLauncher
          hosts={sshHosts}
          onSelectHost={onSelectHost}
          onAddHost={onAddHost}
          onEditHost={onEditHost}
          onDeleteHost={onDeleteHost}
          accentColor={accentColor}
        />
      </div>

      {sessions.map((sess) => (
        <div
          key={sess.id}
          className={`h-full w-full ${activeSessionId === sess.id ? 'block' : 'hidden'}`}
        >
          <Suspense
            fallback={
              <div className="p-4 text-xs text-gray-400 flex items-center justify-center h-full">
                <RefreshCw size={14} className="animate-spin mr-2" />
                <span>Подключение к {sess.host.name || sess.host.host}...</span>
              </div>
            }
          >
            <XTerminal
              ref={(el) => {
                termRefs.current[sess.id] = el;
              }}
              host={sess.host}
              accentColor={accentColor}
              themeMode={themeMode}
              showHeader={false}
              isActive={isActivePanel && activeSessionId === sess.id}
              onStatusChange={(status, err) => onSessionStatusChange(sess.id, status, err)}
              onClose={() => onCloseSession(sess.id)}
            />
          </Suspense>
        </div>
      ))}
    </div>
  );
};
