import { act } from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  mountButton,
  mountCheckbox,
  mountCodeBlock,
  mountCollapsible,
  mountFilterBar,
  mountInput,
  mountModal,
  mountProgressBar,
  mountScrollArea,
  mountToggle,
  openConfirmDialog,
  openPromptDialog,
} from '../index';

function createContainer(): HTMLElement {
  const el = document.createElement('div');
  document.body.appendChild(el);
  return el;
}

const flushTimers = () => new Promise<void>((resolve) => setTimeout(resolve, 20));

describe('@config-studio/ui vanilla controllers', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('mountInput handles value, error, disabled, enter, and destroy', async () => {
    const container = createContainer();
    const onChange = vi.fn();
    const onEnter = vi.fn();

    let ctrl!: ReturnType<typeof mountInput>;
    await act(async () => {
      ctrl = mountInput(container, {
        value: 'init',
        label: 'Server Name',
        placeholder: 'host',
        onChange,
        onEnter,
      });
    });

    const input = container.querySelector('input') as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(input.value).toBe('init');
    expect(container.textContent).toContain('Server Name');

    await act(async () => {
      ctrl.setValue('updated');
      ctrl.setError('Invalid host');
      ctrl.setDisabled(true);
    });
    expect(ctrl.getValue()).toBe('updated');
    expect((container.querySelector('input') as HTMLInputElement).disabled).toBe(true);
    expect(container.textContent).toContain('Invalid host');

    await act(async () => {
      ctrl.setDisabled(false);
    });
    await act(async () => {
      const el = container.querySelector('input') as HTMLInputElement;
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(onEnter).toHaveBeenCalledWith('updated');

    await act(async () => {
      ctrl.destroy();
    });
    expect(container.innerHTML).toBe('');
  });

  it('mountButton updates label, variant, loading, disabled and fires onClick', async () => {
    const container = createContainer();
    const onClick = vi.fn();
    let ctrl!: ReturnType<typeof mountButton>;

    await act(async () => {
      ctrl = mountButton(container, { label: 'Deploy', variant: 'primary', onClick });
    });

    const btn = () => container.querySelector('button') as HTMLButtonElement;
    expect(btn().textContent).toContain('Deploy');

    await act(async () => {
      btn().click();
    });
    expect(onClick).toHaveBeenCalledTimes(1);

    await act(async () => {
      ctrl.setLabel('Deployed');
      ctrl.setLoading(true);
    });
    expect(btn().textContent).toContain('Deployed');
    expect(btn().disabled).toBe(true);

    await act(async () => {
      ctrl.setLoading(false);
      ctrl.setDisabled(true);
    });
    expect(btn().disabled).toBe(true);

    await act(async () => {
      ctrl.destroy();
    });
    expect(container.innerHTML).toBe('');
  });

  it('mountCheckbox and mountToggle track state and notify changes', async () => {
    const cbHost = createContainer();
    const tHost = createContainer();
    const onCb = vi.fn();
    const onToggle = vi.fn();

    let cb!: ReturnType<typeof mountCheckbox>;
    let tg!: ReturnType<typeof mountToggle>;

    await act(async () => {
      cb = mountCheckbox(cbHost, { label: 'Agree', checked: false, onChange: onCb });
      tg = mountToggle(tHost, { label: 'Auto Sync', checked: false, onChange: onToggle });
    });

    const checkboxInput = cbHost.querySelector('input[type="checkbox"]') as HTMLInputElement;
    expect(checkboxInput.checked).toBe(false);

    await act(async () => {
      checkboxInput.click();
    });
    expect(cb.getChecked()).toBe(true);
    expect(onCb).toHaveBeenCalledWith(true);

    const toggleBtn = tHost.querySelector('[role="switch"], button') as HTMLButtonElement;
    await act(async () => {
      toggleBtn.click();
    });
    expect(tg.getChecked()).toBe(true);
    expect(onToggle).toHaveBeenCalledWith(true);

    await act(async () => {
      cb.destroy();
      tg.destroy();
    });
  });

  it('mountFilterBar, mountProgressBar, mountCodeBlock, mountCollapsible, mountScrollArea work', async () => {
    const filterHost = createContainer();
    const progHost = createContainer();
    const codeHost = createContainer();
    const colHost = createContainer();
    const scrollHost = createContainer();

    const onTabChange = vi.fn();
    let filterCtrl!: ReturnType<typeof mountFilterBar>;
    let progCtrl!: ReturnType<typeof mountProgressBar>;
    let codeCtrl!: ReturnType<typeof mountCodeBlock>;
    let colCtrl!: ReturnType<typeof mountCollapsible>;
    let scrollCtrl!: ReturnType<typeof mountScrollArea>;

    await act(async () => {
      filterCtrl = mountFilterBar(filterHost, {
        tabs: [
          { id: 'all', label: 'All' },
          { id: 'errors', label: 'Errors' },
        ],
        activeTabId: 'all',
        countText: '12 items',
        onTabChange,
      });
      progCtrl = mountProgressBar(progHost, { value: 42, label: 'CPU' });
      codeCtrl = mountCodeBlock(codeHost, { code: 'echo hi', title: 'Cmd' });
      colCtrl = mountCollapsible(colHost, { title: 'Details', defaultOpen: false });
      colCtrl.contentEl.textContent = 'Inner Body';
      scrollCtrl = mountScrollArea(scrollHost, { orientation: 'horizontal', horizontalWheel: true });
      scrollCtrl.contentEl.textContent = 'Scrollable';
    });

    expect(filterHost.textContent).toContain('12 items');
    const errTab = Array.from(filterHost.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Errors')
    ) as HTMLButtonElement;
    await act(async () => {
      errTab.click();
    });
    expect(onTabChange).toHaveBeenCalledWith('errors');

    expect(progHost.textContent).toContain('CPU');
    await act(async () => {
      progCtrl.setValue(88, '88%');
    });
    expect(progHost.textContent).toContain('88%');

    expect(codeHost.textContent).toContain('echo hi');
    await act(async () => {
      codeCtrl.setCode('echo bye');
    });
    expect(codeHost.textContent).toContain('echo bye');

    expect(colCtrl.isOpen()).toBe(false);
    await act(async () => {
      colCtrl.setOpen(true);
    });
    expect(colCtrl.isOpen()).toBe(true);
    expect(colHost.textContent).toContain('Inner Body');
    expect(scrollHost.textContent).toContain('Scrollable');

    await act(async () => {
      filterCtrl.destroy();
      progCtrl.destroy();
      codeCtrl.destroy();
      colCtrl.destroy();
      scrollCtrl.destroy();
    });
  });

  it('openConfirmDialog resolves true on confirm and cleans up host', async () => {
    let settled: Promise<boolean>;
    await act(async () => {
      settled = openConfirmDialog({
        title: 'Delete?',
        message: 'Confirm item removal',
        confirmText: 'YesDelete',
        cancelText: 'NoKeep',
      });
    });

    expect(document.body.textContent).toContain('Confirm item removal');
    const confirmBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('YesDelete')
    ) as HTMLButtonElement;

    await act(async () => {
      confirmBtn.click();
    });
    expect(await settled!).toBe(true);
    await act(async () => {
      await flushTimers();
    });
    expect(document.body.textContent).toBe('');
  });

  it('openPromptDialog validates required input and returns edited string', async () => {
    let settled: Promise<string | null>;
    await act(async () => {
      settled = openPromptDialog({
        title: 'Rename',
        defaultValue: 'old-name',
        required: true,
        confirmText: 'SaveName',
      });
    });

    const input = document.body.querySelector('input') as HTMLInputElement;
    expect(input.value).toBe('old-name');

    const saveBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('SaveName')
    ) as HTMLButtonElement;

    await act(async () => {
      saveBtn.click();
    });
    expect(await settled!).toBe('old-name');
    await act(async () => {
      await flushTimers();
    });
    expect(document.body.textContent).toBe('');
  });

  it('mountModal manages slots, header updates, and close lifecycle', async () => {
    const onClose = vi.fn();
    let modal!: ReturnType<typeof mountModal>;

    await act(async () => {
      modal = mountModal({
        id: 'test-vanilla-modal',
        title: 'Initial Modal',
        showFooter: true,
        onClose,
      });
      modal.bodyEl.textContent = 'Modal Body Content';
      modal.footerEl.textContent = 'Footer Content';
    });

    expect(document.getElementById('test-vanilla-modal')).not.toBeNull();
    expect(document.body.textContent).toContain('Initial Modal');
    expect(document.body.textContent).toContain('Modal Body Content');
    expect(document.body.textContent).toContain('Footer Content');

    await act(async () => {
      modal.setTitle('Updated Modal');
    });
    expect(document.body.textContent).toContain('Updated Modal');

    await act(async () => {
      modal.close();
      await flushTimers();
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.getElementById('test-vanilla-modal')).toBeNull();
  });
});
