import { mountDropdown } from '../../components/ui/vanillaDropdown';
import {
  mountCheckbox,
  mountToggle,
  mountScrollArea,
  mountModal,
  mountTable,
  mountList,
  openConfirmDialog,
  openPromptDialog,
  mountInput,
  mountTextarea,
  mountSearchInput,
  mountButton,
  mountCopyButton,
  mountFormField,
  mountStatusBadge,
  mountStatusDot,
  mountPillTabs,
  mountCallout,
  mountEmptyState,
  mountProgressBar,
  mountStatCard,
  mountFilterBar,
  mountCodeBlock,
  mountCollapsible,
} from '../../components/ui/vanillaControls';
import type { PluginLoader } from '../pluginLoader';

export function createUIBridge(mgr: PluginLoader) {
  return {
    ui: {
      toast: (message: string, type?: 'info' | 'success' | 'error' | 'warning', title?: string) => {
        mgr.notificationHandler(message, type as any, title);
      },
      confirm: (config: any) => openConfirmDialog(config),
      prompt: (config: any) => openPromptDialog(config),
      renderDropdown: (container: HTMLElement, config: any) => mountDropdown(container, config),
      renderCheckbox: (container: HTMLElement, config: any) => mountCheckbox(container, config),
      renderToggle: (container: HTMLElement, config: any) => mountToggle(container, config),
      renderScrollArea: (container: HTMLElement, config?: any) => mountScrollArea(container, config),
      renderModal: (config: any) => mountModal(config),
      renderTable: (container: HTMLElement, config: any) => mountTable(container, config),
      renderList: (container: HTMLElement, config: any) => mountList(container, config),
      renderInput: (container: HTMLElement, config?: any) => mountInput(container, config),
      renderTextarea: (container: HTMLElement, config?: any) => mountTextarea(container, config),
      renderSearchInput: (container: HTMLElement, config?: any) => mountSearchInput(container, config),
      renderButton: (container: HTMLElement, config?: any) => mountButton(container, config),
      renderCopyButton: (container: HTMLElement, config: any) => mountCopyButton(container, config),
      renderFormField: (container: HTMLElement, config?: any) => mountFormField(container, config),
      renderStatusBadge: (container: HTMLElement, config: any) => mountStatusBadge(container, config),
      renderStatusDot: (container: HTMLElement, config?: any) => mountStatusDot(container, config),
      renderPillTabs: (container: HTMLElement, config: any) => mountPillTabs(container, config),
      renderCallout: (container: HTMLElement, config: any) => mountCallout(container, config),
      renderEmptyState: (container: HTMLElement, config?: any) => mountEmptyState(container, config),
      renderProgressBar: (container: HTMLElement, config: any) => mountProgressBar(container, config),
      renderStatCard: (container: HTMLElement, config: any) => mountStatCard(container, config),
      renderFilterBar: (container: HTMLElement, config?: any) => mountFilterBar(container, config),
      renderCodeBlock: (container: HTMLElement, config: any) => mountCodeBlock(container, config),
      renderCollapsible: (container: HTMLElement, config: any) => mountCollapsible(container, config),
    },
  };
}
