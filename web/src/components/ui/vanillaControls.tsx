import React, { useCallback } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { Checkbox } from './Checkbox';
import { Toggle } from './Toggle';
import { ScrollArea } from './ScrollArea';
import { Modal, ModalSize, ModalHeight } from './Modal';

export interface VanillaCheckboxConfig {
  checked?: boolean;
  indeterminate?: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  description?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  className?: string;
  id?: string;
}

export interface VanillaCheckboxController {
  getChecked: () => boolean;
  setChecked: (checked: boolean) => void;
  setIndeterminate: (indeterminate: boolean) => void;
  setDisabled: (disabled: boolean) => void;
  destroy: () => void;
}

export function mountCheckbox(
  container: HTMLElement,
  config: VanillaCheckboxConfig
): VanillaCheckboxController {
  let root: Root | null = createRoot(container);
  let checked = Boolean(config.checked);
  let indeterminate = Boolean(config.indeterminate);
  let disabled = Boolean(config.disabled);

  function render() {
    if (!root) return;
    root.render(
      <Checkbox
        id={config.id}
        checked={checked}
        indeterminate={indeterminate}
        label={config.label}
        description={config.description}
        size={config.size || 'sm'}
        disabled={disabled}
        className={config.className}
        onChange={(next) => {
          checked = next;
          indeterminate = false;
          render();
          config.onChange?.(next);
        }}
      />
    );
  }

  render();

  return {
    getChecked: () => checked,
    setChecked: (val: boolean) => {
      checked = Boolean(val);
      render();
    },
    setIndeterminate: (val: boolean) => {
      indeterminate = Boolean(val);
      render();
    },
    setDisabled: (val: boolean) => {
      disabled = Boolean(val);
      render();
    },
    destroy: () => {
      if (root) {
        root.unmount();
        root = null;
      }
    },
  };
}

export interface VanillaToggleConfig {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  description?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  className?: string;
}

export interface VanillaToggleController {
  getChecked: () => boolean;
  setChecked: (checked: boolean) => void;
  setDisabled: (disabled: boolean) => void;
  destroy: () => void;
}

export function mountToggle(
  container: HTMLElement,
  config: VanillaToggleConfig
): VanillaToggleController {
  let root: Root | null = createRoot(container);
  let checked = Boolean(config.checked);
  let disabled = Boolean(config.disabled);

  function render() {
    if (!root) return;
    root.render(
      <Toggle
        checked={checked}
        label={config.label}
        description={config.description}
        size={config.size || 'sm'}
        disabled={disabled}
        className={config.className}
        onChange={(next) => {
          checked = next;
          render();
          config.onChange?.(next);
        }}
      />
    );
  }

  render();

  return {
    getChecked: () => checked,
    setChecked: (val: boolean) => {
      checked = Boolean(val);
      render();
    },
    setDisabled: (val: boolean) => {
      disabled = Boolean(val);
      render();
    },
    destroy: () => {
      if (root) {
        root.unmount();
        root = null;
      }
    },
  };
}

export interface VanillaScrollAreaConfig {
  orientation?: 'vertical' | 'horizontal' | 'both';
  maxHeight?: string | number;
  minHeight?: string | number;
  height?: string | number;
  horizontalWheel?: boolean;
  fillHeight?: boolean;
  className?: string;
  contentClassName?: string;
}

export interface VanillaScrollAreaController {
  contentEl: HTMLElement;
  destroy: () => void;
}

const SlotHost: React.FC<{ slot: HTMLElement; className?: string }> = ({ slot, className }) => {
  const attach = useCallback(
    (node: HTMLDivElement | null) => {
      if (node && !node.contains(slot)) {
        node.appendChild(slot);
      }
    },
    [slot]
  );
  return <div ref={attach} className={className} />;
};

export function mountScrollArea(
  container: HTMLElement,
  config: VanillaScrollAreaConfig = {}
): VanillaScrollAreaController {
  let root: Root | null = createRoot(container);
  const contentEl = document.createElement('div');
  const shouldFill = Boolean(config.fillHeight) || Boolean(config.contentClassName?.includes('h-full'));
  contentEl.className = config.contentClassName || (shouldFill ? 'h-full min-w-0' : 'min-w-0');
  const wrapperClass = shouldFill ? 'h-full min-h-full' : 'min-h-full';

  root.render(
    <ScrollArea
      orientation={config.orientation || 'vertical'}
      maxHeight={config.maxHeight}
      minHeight={config.minHeight}
      height={config.height}
      horizontalWheel={config.horizontalWheel}
      className={config.className || 'h-full'}
      contentClassName={wrapperClass}
    >
      <SlotHost slot={contentEl} className={shouldFill ? 'h-full' : undefined} />
    </ScrollArea>
  );

  return {
    contentEl,
    destroy: () => {
      if (root) {
        root.unmount();
        root = null;
      }
    },
  };
}

export interface VanillaModalConfig {
  id?: string;
  title?: string;
  subtitle?: string;
  badgeText?: string;
  size?: ModalSize;
  height?: ModalHeight;
  allowMaximize?: boolean;
  defaultMaximized?: boolean;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  scrollable?: boolean;
  orientation?: 'vertical' | 'horizontal' | 'both';
  bodyClassName?: string;
  footerJustify?: 'between' | 'end' | 'start';
  showFooter?: boolean;
  onClose?: () => void;
}

export interface VanillaModalController {
  bodyEl: HTMLElement;
  subHeaderEl: HTMLElement;
  headerActionsEl: HTMLElement;
  footerEl: HTMLElement;
  setTitle: (title: string) => void;
  setSubtitle: (subtitle?: string) => void;
  setShowFooter: (show: boolean) => void;
  close: () => void;
  destroy: () => void;
}

export function mountModal(config: VanillaModalConfig): VanillaModalController {
  if (config.id) {
    document.getElementById(config.id)?.remove();
  }

  const host = document.createElement('div');
  if (config.id) host.id = config.id;
  document.body.appendChild(host);

  let root: Root | null = createRoot(host);
  let title = config.title || '';
  let subtitle = config.subtitle;
  let showFooter = Boolean(config.showFooter);
  let closed = false;

  const headerActionsEl = document.createElement('div');
  headerActionsEl.className = 'flex items-center gap-2';

  const subHeaderEl = document.createElement('div');
  subHeaderEl.className = 'shrink-0';

  const bodyEl = document.createElement('div');
  bodyEl.className = config.bodyClassName || 'p-4 sm:p-5 text-xs';

  const footerEl = document.createElement('div');
  footerEl.className = 'w-full flex items-center justify-between gap-3';

  const destroy = () => {
    if (closed) return;
    closed = true;
    if (root) {
      const r = root;
      root = null;
      setTimeout(() => r.unmount(), 0);
    }
    host.remove();
  };

  const handleClose = () => {
    if (closed) return;
    destroy();
    config.onClose?.();
  };

  function render() {
    if (!root || closed) return;
    root.render(
      <Modal
        isOpen={true}
        onClose={handleClose}
        size={config.size || 'lg'}
        height={config.height || 'auto'}
        allowMaximize={config.allowMaximize}
        defaultMaximized={config.defaultMaximized}
        closeOnBackdrop={config.closeOnBackdrop ?? true}
        closeOnEscape={config.closeOnEscape ?? true}
      >
        <Modal.Header
          title={title}
          subtitle={subtitle}
          badge={
            config.badgeText ? (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent/15 text-accent border border-accent/30">
                {config.badgeText}
              </span>
            ) : undefined
          }
          actions={<SlotHost slot={headerActionsEl} />}
        />
        <SlotHost slot={subHeaderEl} className="shrink-0" />
        <Modal.Body
          scrollable={config.scrollable ?? true}
          orientation={config.orientation || 'vertical'}
        >
          <SlotHost slot={bodyEl} />
        </Modal.Body>
        {showFooter && (
          <Modal.Footer justify={config.footerJustify || 'between'}>
            <SlotHost slot={footerEl} className="w-full" />
          </Modal.Footer>
        )}
      </Modal>
    );
  }

  render();

  return {
    bodyEl,
    subHeaderEl,
    headerActionsEl,
    footerEl,
    setTitle: (nextTitle: string) => {
      title = nextTitle;
      render();
    },
    setSubtitle: (nextSubtitle?: string) => {
      subtitle = nextSubtitle;
      render();
    },
    setShowFooter: (nextShow: boolean) => {
      showFooter = Boolean(nextShow);
      render();
    },
    close: handleClose,
    destroy,
  };
}
