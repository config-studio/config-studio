import React from 'react';
import { Lock, Unlock } from 'lucide-react';
import { Modal, Input, Button } from '@config-studio/ui';

interface VaultUnlockModalProps {
  isOpen: boolean;
  onClose: () => void;
  unlockPassword: string;
  setUnlockPassword: (val: string) => void;
  unlockError: string;
  isUnlocking: boolean;
  onSubmit: (e: React.FormEvent) => void;
  t: any;
}

export const VaultUnlockModal: React.FC<VaultUnlockModalProps> = ({
  isOpen,
  onClose,
  unlockPassword,
  setUnlockPassword,
  unlockError,
  isUnlocking,
  onSubmit,
  t,
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm">
      <Modal.Header
        title={t.unlockModalTitle}
        icon={<Lock className="w-4 h-4 text-accent" />}
      />
      <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0">
        <Modal.Body className="space-y-4">
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
            {t.privilegedLockedHelp}
          </p>

          <Input
            type="password"
            peekable
            autoComplete="current-password"
            value={unlockPassword}
            onChange={(e) => setUnlockPassword(e.target.value)}
            placeholder={t.unlockPasswordPlaceholder}
            autoFocus
            error={unlockError}
          />
        </Modal.Body>

        <Modal.Footer justify="end">
          <Button variant="secondary" type="button" onClick={onClose}>
            {t.cancel}
          </Button>
          <Button
            variant="primary"
            type="submit"
            loading={isUnlocking}
            disabled={!unlockPassword}
            icon={<Unlock size={12} />}
          >
            {t.unlockSubmit}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
};
