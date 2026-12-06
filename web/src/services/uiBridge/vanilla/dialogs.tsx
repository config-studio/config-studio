import React from 'react';
import { createRoot, Root } from 'react-dom/client';
import { ConfirmModal } from '@config-studio/ui';
import { Modal, ModalHeight, ModalSize } from '@config-studio/ui';
import { PromptModal } from '@config-studio/ui';
import { ScrollArea } from '@config-studio/ui';
import { createMountRoot, SlotHost } from './utils';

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

export function mountScrollArea(
  container: HTMLElement,
  config: VanillaScrollAreaConfig = {}
): VanillaScrollAreaController {
  const host = createMountRoot(container);
  const contentEl = document.createElement('div');
  const shouldFill = Boolean(config.fillHeight) || Boolean(config.contentClassName?.includes('h-full'));
  contentEl.className = config.contentClassName || (shouldFill ? 'h-full min-w-0' : 'min-w-0');
  const wrapperClass = shouldFill ? 'h-full min-h-full' : 'min-h-full';

  host.render(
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
    destroy: host.destroy,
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

/** Shared promise lifecycle helper for transient detached confirm/prompt dialogs. */
function openDetachedDialog<TResult>(
  renderModal: (finish: (result: TResult) => void) => React.ReactNode
): Promise<TResult> {
  return new Promise((resolve) => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    let root: Root | null = createRoot(host);
    let settled = false;

    const finish = (result: TResult) => {
      if (settled) return;
      settled = true;
      if (root) {
        const r = root;
        root = null;
        setTimeout(() => {
          r.unmount();
          host.remove();
        }, 0);
      } else {
        host.remove();
      }
      resolve(result);
    };

    root.render(renderModal(finish));
  });
}

export interface VanillaConfirmConfig {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'primary';
}

export function openConfirmDialog(config: VanillaConfirmConfig): Promise<boolean> {
  return openDetachedDialog<boolean>((finish) => (
    <ConfirmModal
      isOpen={true}
      title={config.title}
      message={config.message}
      confirmText={config.confirmText}
      cancelText={config.cancelText}
      variant={config.variant || 'danger'}
      onConfirm={() => finish(true)}
      onClose={() => finish(false)}
    />
  ));
}

export interface VanillaPromptConfig {
  title?: string;
  message?: string;
  label?: string;
  placeholder?: string;
  defaultValue?: string;
  multiline?: boolean;
  rows?: number;
  type?: 'text' | 'password' | 'email' | 'url' | 'number';
  required?: boolean;
  requiredMessage?: string;
  validate?: (value: string) => string | undefined | null | Promise<string | undefined | null>;
  confirmText?: string;
  cancelText?: string;
  variant?: 'primary' | 'danger' | 'warning';
  size?: ModalSize;
}

export function openPromptDialog(config: VanillaPromptConfig): Promise<string | null> {
  return openDetachedDialog<string | null>((finish) => (
    <PromptModal
      isOpen={true}
      title={config.title}
      message={config.message}
      label={config.label}
      placeholder={config.placeholder}
      defaultValue={config.defaultValue}
      multiline={config.multiline}
      rows={config.rows}
      type={config.type}
      required={config.required}
      requiredMessage={config.requiredMessage}
      validate={config.validate}
      confirmText={config.confirmText}
      cancelText={config.cancelText}
      variant={config.variant}
      size={config.size}
      onConfirm={(val) => finish(val)}
      onClose={() => finish(null)}
    />
  ));
}
