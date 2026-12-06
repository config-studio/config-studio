import React from 'react';
import { Button, ButtonSize, ButtonVariant } from '@config-studio/ui';
import { Checkbox } from '@config-studio/ui';
import { CopyButton } from '@config-studio/ui';
import { FormField } from '@config-studio/ui';
import { Input } from '@config-studio/ui';
import { SearchInput } from '@config-studio/ui';
import { Textarea } from '@config-studio/ui';
import { Toggle } from '@config-studio/ui';
import { createMountRoot, HtmlFragment, SlotHost } from './utils';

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
  const host = createMountRoot(container);
  let checked = Boolean(config.checked);
  let indeterminate = Boolean(config.indeterminate);
  let disabled = Boolean(config.disabled);

  function render() {
    host.render(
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
    destroy: host.destroy,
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
  const host = createMountRoot(container);
  let checked = Boolean(config.checked);
  let disabled = Boolean(config.disabled);

  function render() {
    host.render(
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
    destroy: host.destroy,
  };
}

export interface VanillaInputConfig {
  id?: string;
  value?: string;
  label?: string;
  description?: string;
  error?: string;
  placeholder?: string;
  type?: 'text' | 'password' | 'email' | 'url' | 'number' | 'search';
  peekable?: boolean;
  copyable?: boolean;
  maskMode?: 'auto' | 'css' | 'native';
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
  onChange?: (value: string) => void;
  onEnter?: (value: string) => void;
}

export interface VanillaInputController {
  getValue: () => string;
  setValue: (value: string) => void;
  setError: (error?: string) => void;
  setDisabled: (disabled: boolean) => void;
  focus: () => void;
  destroy: () => void;
}

export function mountInput(container: HTMLElement, config: VanillaInputConfig = {}): VanillaInputController {
  const host = createMountRoot(container);
  let value = config.value ?? '';
  let error = config.error;
  let disabled = Boolean(config.disabled);
  const inputRef = { current: null as HTMLInputElement | null };

  function render() {
    host.render(
      <Input
        ref={(el) => {
          inputRef.current = el;
        }}
        id={config.id}
        type={config.type || 'text'}
        label={config.label}
        description={config.description}
        error={error}
        placeholder={config.placeholder}
        peekable={config.peekable}
        copyable={config.copyable}
        maskMode={config.maskMode}
        disabled={disabled}
        readOnly={config.readOnly}
        className={config.className}
        value={value}
        onChange={(e) => {
          value = e.target.value;
          render();
          config.onChange?.(value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            config.onEnter?.(value);
          }
        }}
      />
    );
  }

  render();

  return {
    getValue: () => value,
    setValue: (val: string) => {
      value = val ?? '';
      render();
    },
    setError: (err?: string) => {
      error = err;
      render();
    },
    setDisabled: (val: boolean) => {
      disabled = Boolean(val);
      render();
    },
    focus: () => inputRef.current?.focus(),
    destroy: host.destroy,
  };
}

export interface VanillaTextareaConfig {
  id?: string;
  value?: string;
  label?: string;
  description?: string;
  error?: string;
  placeholder?: string;
  rows?: number;
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
  onChange?: (value: string) => void;
}

export interface VanillaTextareaController {
  getValue: () => string;
  setValue: (value: string) => void;
  setError: (error?: string) => void;
  setDisabled: (disabled: boolean) => void;
  focus: () => void;
  destroy: () => void;
}

export function mountTextarea(
  container: HTMLElement,
  config: VanillaTextareaConfig = {}
): VanillaTextareaController {
  const host = createMountRoot(container);
  let value = config.value ?? '';
  let error = config.error;
  let disabled = Boolean(config.disabled);
  const taRef = { current: null as HTMLTextAreaElement | null };

  function render() {
    host.render(
      <Textarea
        ref={(el) => {
          taRef.current = el;
        }}
        id={config.id}
        label={config.label}
        description={config.description}
        error={error}
        placeholder={config.placeholder}
        rows={config.rows}
        disabled={disabled}
        readOnly={config.readOnly}
        className={config.className}
        value={value}
        onChange={(e) => {
          value = e.target.value;
          render();
          config.onChange?.(value);
        }}
      />
    );
  }

  render();

  return {
    getValue: () => value,
    setValue: (val: string) => {
      value = val ?? '';
      render();
    },
    setError: (err?: string) => {
      error = err;
      render();
    },
    setDisabled: (val: boolean) => {
      disabled = Boolean(val);
      render();
    },
    focus: () => taRef.current?.focus(),
    destroy: host.destroy,
  };
}

export interface VanillaSearchInputConfig {
  value?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  onChange?: (value: string) => void;
  onClear?: () => void;
}

export interface VanillaSearchInputController {
  getValue: () => string;
  setValue: (value: string) => void;
  setDisabled: (disabled: boolean) => void;
  focus: () => void;
  destroy: () => void;
}

export function mountSearchInput(
  container: HTMLElement,
  config: VanillaSearchInputConfig = {}
): VanillaSearchInputController {
  const host = createMountRoot(container);
  let value = config.value ?? '';
  let disabled = Boolean(config.disabled);
  const inputRef = { current: null as HTMLInputElement | null };

  function render() {
    host.render(
      <SearchInput
        ref={(el) => {
          inputRef.current = el;
        }}
        value={value}
        placeholder={config.placeholder}
        disabled={disabled}
        className={config.className}
        inputClassName={config.inputClassName}
        onChange={(next) => {
          value = next;
          render();
          config.onChange?.(value);
        }}
        onClear={config.onClear}
      />
    );
  }

  render();

  return {
    getValue: () => value,
    setValue: (val: string) => {
      value = val ?? '';
      render();
    },
    setDisabled: (val: boolean) => {
      disabled = Boolean(val);
      render();
    },
    focus: () => inputRef.current?.focus(),
    destroy: host.destroy,
  };
}

export interface VanillaButtonConfig {
  label?: string;
  html?: string;
  iconHtml?: string;
  rightIconHtml?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  title?: string;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  onClick?: () => void;
}

export interface VanillaButtonController {
  setLabel: (label: string) => void;
  setLoading: (loading: boolean) => void;
  setDisabled: (disabled: boolean) => void;
  setVariant: (variant: ButtonVariant) => void;
  destroy: () => void;
}

export function mountButton(container: HTMLElement, config: VanillaButtonConfig = {}): VanillaButtonController {
  const host = createMountRoot(container);
  let cfg = { ...config };

  function render() {
    host.render(
      <Button
        variant={cfg.variant || 'secondary'}
        size={cfg.size || 'md'}
        loading={Boolean(cfg.loading)}
        disabled={Boolean(cfg.disabled)}
        title={cfg.title}
        type={cfg.type || 'button'}
        className={cfg.className}
        icon={cfg.iconHtml ? <HtmlFragment html={cfg.iconHtml} /> : undefined}
        rightIcon={cfg.rightIconHtml ? <HtmlFragment html={cfg.rightIconHtml} /> : undefined}
        onClick={() => cfg.onClick?.()}
      >
        {cfg.html ? <HtmlFragment html={cfg.html} /> : cfg.label}
      </Button>
    );
  }

  render();

  return {
    setLabel: (label: string) => {
      cfg = { ...cfg, label, html: undefined };
      render();
    },
    setLoading: (loading: boolean) => {
      cfg = { ...cfg, loading: Boolean(loading) };
      render();
    },
    setDisabled: (disabled: boolean) => {
      cfg = { ...cfg, disabled: Boolean(disabled) };
      render();
    },
    setVariant: (variant: ButtonVariant) => {
      cfg = { ...cfg, variant };
      render();
    },
    destroy: host.destroy,
  };
}

export interface VanillaCopyButtonConfig {
  value: string | (() => string);
  label?: string;
  copiedLabel?: string;
  title?: string;
  copiedTitle?: string;
  variant?: ButtonVariant | 'icon';
  size?: ButtonSize;
  disabled?: boolean;
  className?: string;
  onCopied?: (text: string) => void;
}

export interface VanillaCopyButtonController {
  setValue: (value: string | (() => string)) => void;
  setDisabled: (disabled: boolean) => void;
  destroy: () => void;
}

export function mountCopyButton(
  container: HTMLElement,
  config: VanillaCopyButtonConfig
): VanillaCopyButtonController {
  const host = createMountRoot(container);
  let cfg = { ...config };

  function render() {
    host.render(
      <CopyButton
        value={cfg.value}
        label={cfg.label}
        copiedLabel={cfg.copiedLabel}
        title={cfg.title}
        copiedTitle={cfg.copiedTitle}
        variant={cfg.variant}
        size={cfg.size}
        disabled={cfg.disabled}
        className={cfg.className}
        onCopied={cfg.onCopied}
      />
    );
  }

  render();

  return {
    setValue: (value: string | (() => string)) => {
      cfg = { ...cfg, value };
      render();
    },
    setDisabled: (disabled: boolean) => {
      cfg = { ...cfg, disabled: Boolean(disabled) };
      render();
    },
    destroy: host.destroy,
  };
}

export interface VanillaFormFieldConfig {
  label?: string;
  required?: boolean;
  hint?: string;
  description?: string;
  error?: string;
  rightSlotHtml?: string;
  htmlFor?: string;
  className?: string;
}

export interface VanillaFormFieldController {
  contentEl: HTMLElement;
  setLabel: (label?: string) => void;
  setError: (error?: string) => void;
  setHint: (hint?: string) => void;
  destroy: () => void;
}

export function mountFormField(
  container: HTMLElement,
  config: VanillaFormFieldConfig = {}
): VanillaFormFieldController {
  const host = createMountRoot(container);
  let cfg = { ...config };
  const contentEl = document.createElement('div');
  contentEl.className = 'w-full min-w-0';

  function render() {
    host.render(
      <FormField
        label={cfg.label}
        required={cfg.required}
        hint={cfg.hint}
        description={cfg.description}
        error={cfg.error}
        htmlFor={cfg.htmlFor}
        className={cfg.className}
        rightSlot={cfg.rightSlotHtml ? <HtmlFragment html={cfg.rightSlotHtml} /> : undefined}
      >
        <SlotHost slot={contentEl} className="w-full min-w-0" />
      </FormField>
    );
  }

  render();

  return {
    contentEl,
    setLabel: (label?: string) => {
      cfg = { ...cfg, label };
      render();
    },
    setError: (error?: string) => {
      cfg = { ...cfg, error };
      render();
    },
    setHint: (hint?: string) => {
      cfg = { ...cfg, hint, description: undefined };
      render();
    },
    destroy: host.destroy,
  };
}
