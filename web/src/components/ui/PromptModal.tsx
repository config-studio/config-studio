import React, { useEffect, useRef, useState } from 'react';
import { PencilLine } from 'lucide-react';
import { Modal, ModalSize } from './Modal';
import { Button } from './Button';
import { Input } from './Input';
import { Textarea } from './Textarea';

export interface PromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (value: string) => void | Promise<void>;
  title?: string;
  message?: React.ReactNode;
  label?: React.ReactNode;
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
  loading?: boolean;
}

/**
 * Non-blocking single-line or multiline input modal replacing native window.prompt(),
 * with optional required guard and sync/async validation.
 */
export const PromptModal: React.FC<PromptModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Введите значение',
  message,
  label,
  placeholder,
  defaultValue = '',
  multiline = false,
  rows = 4,
  type = 'text',
  required = true,
  requiredMessage = 'Значение не может быть пустым',
  validate,
  confirmText = 'Продолжить',
  cancelText = 'Отмена',
  variant = 'primary',
  size = 'sm',
  loading = false,
}) => {
  const [value, setValue] = useState(defaultValue);
  const [error, setError] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setValue(defaultValue ?? '');
    setError(undefined);
    setSubmitting(false);

    const timer = setTimeout(() => {
      const target = multiline ? textareaRef.current : inputRef.current;
      if (target) {
        target.focus();
        target.select();
      }
    }, 30);

    return () => clearTimeout(timer);
  }, [isOpen, defaultValue, multiline]);

  const busy = loading || submitting;

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (busy) return;

    if (required && !value.trim()) {
      setError(requiredMessage);
      return;
    }

    setSubmitting(true);
    try {
      if (validate) {
        const validationError = await validate(value);
        if (validationError) {
          setError(validationError);
          setSubmitting(false);
          return;
        }
      }

      await onConfirm(value);
    } catch (err: any) {
      setError(err?.message || 'Не удалось выполнить действие');
    } finally {
      setSubmitting(false);
    }
  };

  const handleValueChange = (next: string) => {
    setValue(next);
    if (error) setError(undefined);
  };

  return (
    <Modal isOpen={isOpen} onClose={busy ? () => {} : onClose} size={size} allowMaximize={false}>
      <Modal.Header title={title} />
      <form onSubmit={handleSubmit}>
        <Modal.Body scrollable={false} className="p-5 space-y-3">
          {message && (
            <div className="flex items-start space-x-3 p-3 rounded-xl bg-black/5 dark:bg-white/5 border border-base-border text-xs text-gray-700 dark:text-gray-200 leading-relaxed">
              <div className="p-1.5 rounded-lg bg-accent/15 text-accent shrink-0 mt-0.5">
                <PencilLine size={14} />
              </div>
              <div className="min-w-0 flex-1">{message}</div>
            </div>
          )}

          {multiline ? (
            <Textarea
              ref={textareaRef}
              label={label}
              value={value}
              rows={rows}
              placeholder={placeholder}
              error={error}
              disabled={busy}
              onChange={(e) => handleValueChange(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  void handleSubmit();
                }
              }}
            />
          ) : (
            <Input
              ref={inputRef}
              type={type}
              label={label}
              value={value}
              placeholder={placeholder}
              error={error}
              disabled={busy}
              peekable={type === 'password'}
              onChange={(e) => handleValueChange(e.target.value)}
            />
          )}
        </Modal.Body>
        <Modal.Footer justify="end">
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            {cancelText}
          </Button>
          <Button
            type="submit"
            variant={variant === 'danger' ? 'danger' : 'primary'}
            loading={busy}
          >
            {confirmText}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
};

PromptModal.displayName = 'PromptModal';
