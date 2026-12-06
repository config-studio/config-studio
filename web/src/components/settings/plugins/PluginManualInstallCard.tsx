import React from 'react';
import { Upload, FileArchive, Link2, FolderOpen } from 'lucide-react';
import {
  Card,
  Input,
  Button,
  SectionHeader,
  PillTabs,
  Dropzone,
  Callout,
} from '@config-studio/ui';

interface PluginManualInstallCardProps {
  installTab: 'zip' | 'url';
  setInstallTab: (tab: 'zip' | 'url') => void;
  installUrl: string;
  setInstallUrl: (url: string) => void;
  isInstalling: boolean;
  installMsg: { text: string; isError?: boolean } | null;
  setInstallMsg: (msg: { text: string; isError?: boolean } | null) => void;
  onZipFile: (file: File) => void;
  onInstallFromUrl: () => void;
  t: any;
}

export const PluginManualInstallCard: React.FC<PluginManualInstallCardProps> = ({
  installTab,
  setInstallTab,
  installUrl,
  setInstallUrl,
  isInstalling,
  installMsg,
  setInstallMsg,
  onZipFile,
  onInstallFromUrl,
  t,
}) => {
  return (
    <Card className="p-4 space-y-3">
      <SectionHeader icon={<Upload size={14} />} title={t.installPlugin} />

      <div className="pb-1">
        <PillTabs
          items={[
            { id: 'zip', label: t.installZipTab, icon: <FileArchive size={13} /> },
            { id: 'url', label: t.installUrlTab, icon: <Link2 size={13} /> },
          ]}
          activeId={installTab}
          onChange={(id) => setInstallTab(id as 'zip' | 'url')}
          variant="segmented"
          size="sm"
          className="w-full sm:w-auto"
        />
      </div>

      {installTab === 'zip' && (
        <Dropzone
          accept=".zip,.cspkg"
          title={t.dropZipHere}
          subtitle={t.orClickToUploadZip}
          onFileSelected={onZipFile}
          loading={isInstalling}
        />
      )}

      {installTab === 'url' && (
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <div className="flex-1">
              <Input
                value={installUrl}
                onChange={(e) => setInstallUrl(e.target.value)}
                placeholder={t.pluginUrlPlaceholder}
              />
            </div>
            <Button
              variant="primary"
              size="md"
              onClick={onInstallFromUrl}
              disabled={isInstalling || !installUrl.trim()}
              loading={isInstalling}
            >
              {t.installBtn}
            </Button>
          </div>
          <p className="text-[10px] text-gray-400">{t.githubUrlTip}</p>
        </div>
      )}

      <div className="flex items-start space-x-2 pt-2 border-t border-base-border text-[11px] text-gray-400">
        <FolderOpen size={14} className="mt-0.5 shrink-0 text-accent" />
        <span>{t.directPlacementTip}</span>
      </div>

      {installMsg && (
        <Callout
          variant={installMsg.isError ? 'error' : 'success'}
          onClose={() => setInstallMsg(null)}
        >
          {installMsg.text}
        </Callout>
      )}
    </Card>
  );
};
