import React from 'react';
import { LogViewer } from '@config-studio/ui';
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
            onClear={() => logStreamService.clear(sess.id)}
            onReconnect={() => logStreamService.reconnect(sess.id)}
          />
        </div>
      ))}
    </div>
  );
};
