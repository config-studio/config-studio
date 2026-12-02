import React from 'react';
import { RefreshCw, Server } from 'lucide-react';
import { SysInfoState } from '../../services/sysinfo';
import { Badge, Button, IconButton, Modal } from '@config-studio/ui';
import { SysInfoPanel } from './SysInfoPanel';
import { translations } from '../../utils/i18n';

interface SysInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: SysInfoState;
  onRefresh: () => void;
  language?: string;
  accentColor?: string;
}

export const SysInfoModal: React.FC<SysInfoModalProps> = ({
  isOpen,
  onClose,
  state,
  onRefresh,
  language = 'ru',
}) => {
  const t = (translations as any)[language] || translations.ru;
  const { metrics, loading, activeNodeName } = state;

  const subtitle = metrics
    ? `${metrics.hostname} • ${metrics.os}/${metrics.arch} • ${metrics.numCpu} ${t.sysinfoCores || 'cores'}`
    : undefined;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <Modal.Header
        icon={<Server size={16} className="text-emerald-500" />}
        title={t.sysinfoTitle || 'Мониторинг узла'}
        subtitle={subtitle}
        badge={
          <Badge variant="neutral" size="sm" className="font-mono text-emerald-600 dark:text-emerald-400">
            {activeNodeName}
          </Badge>
        }
        actions={
          <IconButton
            icon={<RefreshCw size={14} className={loading ? 'animate-spin text-emerald-500' : ''} />}
            onClick={onRefresh}
            disabled={loading}
            title={t.sysinfoRefresh || 'Обновить'}
          />
        }
      />
      <Modal.Body className="p-5">
        <SysInfoPanel state={state} language={language} />
      </Modal.Body>
      <Modal.Footer justify="between">
        <span className="text-[11px] text-[var(--text-muted)] font-mono">
          {state.lastUpdated ? `Обновлено: ${state.lastUpdated.toLocaleTimeString()}` : ''}
        </span>
        <Button variant="primary" size="sm" onClick={onClose}>
          Закрыть
        </Button>
      </Modal.Footer>
    </Modal>
  );
};
