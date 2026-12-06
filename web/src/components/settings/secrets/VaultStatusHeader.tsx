import React from 'react';
import { Key, Shield, ShieldCheck, Lock, Unlock, CheckCircle2, Plus } from 'lucide-react';
import { SecretsStatus } from '../../../types';
import { Card, Button, Badge, Callout } from '@config-studio/ui';

interface VaultStatusHeaderProps {
  authEnabled: boolean;
  secretsStatus: SecretsStatus | null;
  onNavigateToSecurity: () => void;
  onOpenUnlock: () => void;
  onOpenCreateSecret: () => void;
  t: any;
}

export const VaultStatusHeader: React.FC<VaultStatusHeaderProps> = ({
  authEnabled,
  secretsStatus,
  onNavigateToSecurity,
  onOpenUnlock,
  onOpenCreateSecret,
  t,
}) => {
  return (
    <>
      <Card className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="p-2.5 rounded-xl bg-accent/10 border border-accent/20 text-accent shrink-0">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                {t.secretsTitle}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {t.secretsSubtitle}
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <Badge variant="accent" size="md" icon={<ShieldCheck size={13} />}>
              {secretsStatus?.backend || 'Windows Credential Manager'}
            </Badge>
          </div>
        </div>

        <div className="pt-2 border-t border-base-border flex items-center space-x-2 text-[11px] text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 size={13} className="shrink-0" />
          <span>{t.zeroSecretNotice}</span>
        </div>
      </Card>

      {!authEnabled && (
        <Callout
          variant="neutral"
          icon={<Shield className="w-4 h-4 text-gray-400 shrink-0" />}
          action={
            <Button
              variant="outline"
              size="xs"
              onClick={onNavigateToSecurity}
              icon={<Shield size={12} />}
            >
              {t.tabSecurity}
            </Button>
          }
          title={t.authRequiredToManage}
        >
          {t.authRequiredHelp}
        </Callout>
      )}

      {authEnabled && !secretsStatus?.privilegedActive && (
        <Card className="p-4 flex items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-black/5 dark:bg-black/30 border border-base-border text-gray-500 dark:text-gray-400">
              <Lock size={18} />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-gray-900 dark:text-gray-200">
                {t.privilegedLocked}
              </h4>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                {t.privilegedLockedHelp}
              </p>
            </div>
          </div>

          <Button variant="primary" size="md" onClick={onOpenUnlock} icon={<Unlock size={14} />}>
            {t.unlockSecretsBtn}
          </Button>
        </Card>
      )}

      {authEnabled && secretsStatus?.privilegedActive && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3">
          <Badge variant="success" size="md" icon={<CheckCircle2 size={15} />}>
            {t.privilegedActiveBadge} (15m)
          </Badge>

          <Button variant="primary" size="sm" onClick={onOpenCreateSecret} icon={<Plus size={14} />}>
            {t.addSecretBtn}
          </Button>
        </div>
      )}
    </>
  );
};
