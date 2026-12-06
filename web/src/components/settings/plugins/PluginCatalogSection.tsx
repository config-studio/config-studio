import React from 'react';
import { Sparkles, RefreshCw, CheckCircle2, Download } from 'lucide-react';
import { CatalogItem, PluginItem } from '../../../types';
import {
  Card,
  Button,
  Badge,
  SectionHeader,
  IconButton,
  List,
  ListItem,
} from '@config-studio/ui';

function semverCompare(a?: string, b?: string): number {
  if (!a || !b) return 0;
  const pa = a.replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const na = pa[i] || 0;
    const nb = pb[i] || 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

interface PluginCatalogSectionProps {
  catalogItems: CatalogItem[];
  pluginsList: PluginItem[];
  isLoadingCatalog: boolean;
  isLoadingPlugins: boolean;
  installingCatalogId: string | null;
  isInstalling: boolean;
  language: string;
  t: any;
  onRefreshAll: () => void;
  onInspectCatalogItem: (item: CatalogItem) => void;
}

export const PluginCatalogSection: React.FC<PluginCatalogSectionProps> = ({
  catalogItems,
  pluginsList,
  isLoadingCatalog,
  isLoadingPlugins,
  installingCatalogId,
  isInstalling,
  language,
  t,
  onRefreshAll,
  onInspectCatalogItem,
}) => {
  return (
    <Card className="p-4 space-y-3">
      <SectionHeader
        icon={<Sparkles size={14} />}
        title={t.catalogTitle}
        subtitle={t.catalogSubtitle}
        rightElement={
          <IconButton
            variant="ghost"
            size="sm"
            onClick={onRefreshAll}
            title={t.refreshCatalogTooltip}
            loading={isLoadingCatalog || isLoadingPlugins}
            icon={<RefreshCw size={13} />}
          />
        }
      />

      <List
        variant="cards"
        loading={isLoadingCatalog}
        loadingText={t.catalogLoading}
        isEmpty={catalogItems.length === 0}
        emptyTitle={t.catalogEmpty}
      >
        {catalogItems.map((catItem) => {
          const isInstalled = pluginsList.some((p) => p.id === catItem.id);
          const isInstallingThis = installingCatalogId === catItem.id;
          const installed = isInstalled ? pluginsList.find((p) => p.id === catItem.id) : undefined;
          const hasUpdate = Boolean(installed && semverCompare(catItem.version, installed.version) > 0);

          return (
            <ListItem
              key={catItem.id}
              title={catItem.name}
              subtitle={catItem.description}
              badges={
                <>
                  <Badge variant="neutral" size="sm">
                    v{catItem.version}
                  </Badge>
                  {catItem.official && (
                    <Badge variant="info" size="sm">
                      {t.catalogOfficialBadge}
                    </Badge>
                  )}
                </>
              }
              actions={
                isInstalled ? (
                  hasUpdate ? (
                    <Button
                      variant="primary"
                      size="sm"
                      className="h-7 px-2.5 text-xs gap-1.5 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 text-white border-0 shadow-sm leading-none whitespace-nowrap"
                      onClick={() => onInspectCatalogItem(catItem)}
                      disabled={isInstallingThis || isInstalling}
                      loading={isInstallingThis}
                      icon={<RefreshCw size={12} className={`shrink-0 ${isInstallingThis ? 'animate-spin' : ''}`} />}
                    >
                      {isInstallingThis
                        ? t.installing
                        : language === 'en'
                        ? `Update to v${catItem.version}`
                        : `Обновить до v${catItem.version}`}
                    </Button>
                  ) : (
                    <Badge variant="success" size="sm" icon={<CheckCircle2 size={13} />}>
                      {t.catalogInstalled}
                    </Badge>
                  )
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => onInspectCatalogItem(catItem)}
                    disabled={isInstallingThis || isInstalling}
                    loading={isInstallingThis}
                    icon={<Download size={13} />}
                  >
                    {isInstallingThis ? t.installing : t.installCatalogBtn}
                  </Button>
                )
              }
            />
          );
        })}
      </List>
    </Card>
  );
};
