import React from 'react';
import { LogViewer, Button, EmptyState } from '@config-studio/ui';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { SSHHost } from '../../types';
import { logStreamService, LogStreamSession } from '../../services/logStream';
import { LogStreamLauncher } from '../logs/LogStreamLauncher';

interface LogsDockTabProps {
  sshHosts: SSHHost[];
  logSessions: LogStreamSession[];
  activeLogSessionId: string;
  accentColor: string;
}

export const LogsDockTab: React.FC<LogsDockTabProps> = ({
  sshHosts,
  logSessions,
  activeLogSessionId,
  accentColor,
}) => {
  return (
    <div className="h-full w-full bg-base flex flex-col overflow-hidden relative">
      <div className={`h-full w-full ${activeLogSessionId === 'launcher' ? 'block' : 'hidden'}`}>
        <LogStreamLauncher
          hosts={sshHosts}
          onStartStream={(options) => {
            logStreamService.openStream(options);
          }}
          accentColor={accentColor}
        />
      </div>

      {logSessions.map((sess) => (
        <div
          key={sess.id}
          className={`h-full w-full ${activeLogSessionId === sess.id ? 'block' : 'hidden'}`}
        >
          <LogViewer
            entries={sess.entries}
            isConnected={sess.status === 'connected'}
            statusText={
              sess.status === 'connected'
                ? 'CONNECTED'
                : sess.status === 'connecting'
                ? 'CONNECTING'
                : sess.status === 'error'
                ? 'ERROR'
                : 'CLOSED'
            }
            title={sess.title}
            source={sess.source}
            emptyPlaceholder={
              sess.status === 'error' ? (
                <EmptyState
                  icon={<AlertCircle size={22} className="text-red-400" />}
                  title="Ошибка подключения к логам"
                  description={sess.errorMessage || 'Не удалось открыть поток логов'}
                  action={
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<RefreshCw size={12} />}
                      onClick={() => logStreamService.reconnect(sess.id)}
                    >
                      Переподключиться
                    </Button>
                  }
                />
              ) : undefined
            }
            onClear={() => logStreamService.clear(sess.id)}
            onReconnect={() => logStreamService.reconnect(sess.id)}
          />
        </div>
      ))}
    </div>
  );
};
