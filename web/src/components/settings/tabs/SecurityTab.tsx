import React from 'react';
import {
  Shield,
  Cpu,
  Key,
  Check,
  ShieldCheck,
  Globe,
  Info,
} from 'lucide-react';
import { Card, Input, Button, Toggle, Badge, SectionHeader, CopyButton, ScrollArea } from '@config-studio/ui';

interface SecurityTabProps {
  authEnabled: boolean;
  setAuthEnabled: (v: boolean) => void;
  authUser: string;
  setAuthUser: (v: string) => void;
  authPass: string;
  setAuthPass: (v: string) => void;
  authPassConfirm: string;
  setAuthPassConfirm: (v: string) => void;
  hasAuthPass?: boolean;
  initialAuthEnabled?: boolean;
  authPassError?: string | null;
  onClearAuthPassError?: () => void;
  apiEnabled: boolean;
  setApiEnabled: (v: boolean) => void;
  apiKey: string;
  setApiKey: (v: string) => void;
  structureGuardEnabled: boolean;
  setStructureGuardEnabled: (v: boolean) => void;
  criticalPatterns: string;
  setCriticalPatterns: (v: string) => void;
  trustedProxies: string;
  setTrustedProxies: (v: string) => void;
  trustForwardAuth: boolean;
  setTrustForwardAuth: (v: boolean) => void;
  t: any;
}

export const SecurityTab: React.FC<SecurityTabProps> = ({
  authEnabled,
  setAuthEnabled,
  authUser,
  setAuthUser,
  authPass,
  setAuthPass,
  authPassConfirm,
  setAuthPassConfirm,
  hasAuthPass,
  initialAuthEnabled,
  authPassError,
  onClearAuthPassError,
  apiEnabled,
  setApiEnabled,
  apiKey,
  setApiKey,
  structureGuardEnabled,
  setStructureGuardEnabled,
  criticalPatterns,
  setCriticalPatterns,
  trustedProxies,
  setTrustedProxies,
  trustForwardAuth,
  setTrustForwardAuth,
  t,
}) => {
  const generateRandomKey = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = 'cs_';
    for (let i = 0; i < 32; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setApiKey(result);
  };

  return (
    <ScrollArea orientation="vertical" className="p-6 flex-1 min-h-0" contentClassName="space-y-5">
      {/* Direct Authentication Card */}
      <Card className="p-4 space-y-3">
        <SectionHeader
          icon={<Shield className="w-4 h-4" />}
          title={
            <span className="flex items-center space-x-2">
              <span>{t.authSettings}</span>
              <Badge variant={hasAuthPass ? 'success' : 'warning'} size="sm">
                {hasAuthPass ? t.passwordSet : t.passwordNotSet}
              </Badge>
            </span>
          }
          rightElement={
            <Toggle
              checked={authEnabled}
              onChange={(v) => {
                setAuthEnabled(v);
                onClearAuthPassError?.();
              }}
              size="md"
            />
          }
        />

        <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
          {t.authHelp}
        </p>

        {!authEnabled && initialAuthEnabled && hasAuthPass && (
          <p className="text-[11px] text-amber-500 dark:text-amber-400 leading-relaxed">
            {t.authDisableResetHint}
          </p>
        )}

        {authEnabled && (
          <div className="space-y-3 pt-2 border-t border-base-border/60">
            <Input
              label={t.username}
              type="text"
              name="cs-auth-username"
              autoComplete="off"
              value={authUser}
              onChange={(e) => setAuthUser(e.target.value)}
              placeholder="admin"
            />
            <Input
              label={t.newPassword}
              type="password"
              name="cs-new-auth-password"
              autoComplete="new-password"
              required={authEnabled && !hasAuthPass}
              peekable
              placeholder={
                hasAuthPass
                  ? 'Введите новый пароль для смены...'
                  : 'Задайте пароль (обязательно)...'
              }
              value={authPass}
              onChange={(e) => {
                setAuthPass(e.target.value);
                onClearAuthPassError?.();
              }}
              error={authPassError || undefined}
            />
            {authPass.length > 0 && (
              <Input
                label="Подтвердите новый пароль"
                type="password"
                name="cs-confirm-auth-password"
                autoComplete="new-password"
                peekable
                placeholder="Повторите новый пароль..."
                value={authPassConfirm}
                onChange={(e) => setAuthPassConfirm(e.target.value)}
                error={
                  authPassConfirm.length > 0 && authPassConfirm !== authPass
                    ? 'Пароли не совпадают'
                    : undefined
                }
              />
            )}
          </div>
        )}
      </Card>

      {/* REST API Access Setting Card */}
      <Card className="p-4 space-y-3">
        <SectionHeader
          icon={<Cpu className="w-4 h-4" />}
          title={t.enableApi}
          rightElement={
            <Toggle
              checked={apiEnabled}
              onChange={(val) => {
                setApiEnabled(val);
                if (val && !apiKey) {
                  generateRandomKey();
                }
              }}
              size="md"
            />
          }
        />

        <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
          {t.enableApiHelp}
        </p>

        {apiEnabled ? (
          <div className="space-y-2 pt-2 border-t border-base-border/60">
            <label className="block text-[11px] font-medium text-gray-700 dark:text-gray-300">
              {t.apiKey}
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="text"
                readOnly
                value={apiKey}
                className="flex-1 px-3 py-1.5 bg-white dark:bg-black/30 border border-base-border rounded-xl text-xs font-mono text-gray-900 dark:text-white select-all focus:outline-none"
              />
              <CopyButton
                value={apiKey}
                label="Copy"
                copiedLabel={t.copied || 'Скопировано'}
                variant="secondary"
                size="sm"
                title="Copy API Key"
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={generateRandomKey}
                icon={<Key className="w-3.5 h-3.5 text-accent" />}
                title={t.generateApiKey}
              />
            </div>
            <p className="text-[10px] text-gray-400 font-mono">
              curl -H &quot;X-API-Key: {apiKey ? apiKey.substring(0, 10) + '...' : 'YOUR_KEY'}&quot; http://&lt;host&gt;:8080/api/fs/tree
            </p>
          </div>
        ) : (
          <div className="flex items-center space-x-2 text-[11px] text-emerald-600 dark:text-emerald-400 pt-1">
            <Check className="w-3.5 h-3.5" />
            <span>{t.apiDisabledNote}</span>
          </div>
        )}
      </Card>

      {/* Reverse Proxy & Trusted Networks Card */}
      <Card className="p-4 space-y-3">
        <SectionHeader
          icon={<Globe className="w-4 h-4 text-accent" />}
          title={t.trustedProxiesTitle || 'Реверс-прокси и доверенные сети'}
          rightElement={
            <Toggle
              checked={trustForwardAuth}
              onChange={setTrustForwardAuth}
              size="md"
            />
          }
        />

        <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
          {t.trustedProxiesDesc || 'Укажите CIDR адреса доверенных обратных прокси (Traefik, Nginx, Caddy). Тумблер справа активирует авторизацию через внешние заголовки прокси (Forward Auth: X-Forwarded-User).'}
        </p>

        <div className="space-y-2 pt-2 border-t border-base-border/60">
          <div className="flex items-center justify-between">
            <label className="block text-[11px] font-semibold text-gray-800 dark:text-gray-200">
              {t.trustedProxiesLabel || 'Доверенные подсети / IP прокси'}
            </label>
            <span className="text-[10px] text-accent font-medium px-2 py-0.5 rounded-md bg-accent/10 border border-accent/20">
              Построчно или через запятую
            </span>
          </div>

          <textarea
            rows={3}
            value={trustedProxies}
            onChange={(e) => setTrustedProxies(e.target.value)}
            placeholder="127.0.0.1/32&#10;::1/128&#10;192.168.10.9&#10;192.168.0.0/24"
            className="w-full px-3 py-2 bg-white dark:bg-black/30 border border-base-border rounded-xl text-xs font-mono text-gray-900 dark:text-white focus:outline-none focus:border-accent"
          />

          <div className="flex items-start space-x-2 text-[11px] text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-white/[0.04] p-2.5 rounded-xl border border-base-border/70">
            <Info className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
            <div className="space-y-0.5 leading-tight">
              <div>
                Разрешены как отдельные IP-адреса, так и диапазоны CIDR (через перенос строки, запятую или пробел).
              </div>
              <div className="text-[10px] text-gray-400 font-mono">
                Примеры: <code>127.0.0.1/32</code>, <code>::1/128</code>, <code>192.168.10.9</code>, <code>192.168.0.0/24</code>, <code>10.0.0.0/8</code>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Structure Guard (Deep Pre-Save Validation) Card */}
      <Card className="p-4 space-y-3">
        <SectionHeader
          icon={<ShieldCheck className="w-4 h-4 text-emerald-400" />}
          title="Structure Guard & Pre-Save Guard"
          rightElement={
            <Toggle
              checked={structureGuardEnabled}
              onChange={setStructureGuardEnabled}
              size="md"
            />
          }
        />

        <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
          {t.structureGuardDesc}
        </p>

        {structureGuardEnabled && (
          <div className="space-y-2 pt-2 border-t border-base-border/60">
            <label className="block text-[11px] font-medium text-gray-700 dark:text-gray-300">
              {t.criticalPatternsLabel}
            </label>
            <textarea
              rows={3}
              value={criticalPatterns}
              onChange={(e) => setCriticalPatterns(e.target.value)}
              placeholder="*.prod.json&#10;k8s/*.yaml&#10;my-service.conf"
              className="w-full px-3 py-2 bg-white dark:bg-black/30 border border-base-border rounded-xl text-xs font-mono text-gray-900 dark:text-white focus:outline-none focus:border-accent"
            />
            <p className="text-[10px] text-gray-400 leading-normal">
              {t.criticalPatternsHelp} <code>docker-compose*.yml</code>, <code>nginx.conf</code>, <code>*.service</code>, <code>.env.production</code>, <code>Caddyfile</code>, <code>*.prod.yaml</code>
            </p>
          </div>
        )}
      </Card>
    </ScrollArea>
  );
};
