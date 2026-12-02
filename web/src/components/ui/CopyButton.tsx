import React, { useState, useRef, useEffect } from 'react';
import { Copy, Check } from 'lucide-react';
import { Button, ButtonSize, ButtonVariant } from './Button';
import { IconButton, IconButtonSize, IconButtonVariant } from './IconButton';
import { copyToClipboard } from './clipboard';

export interface CopyButtonProps {
  value: string | (() => string);
  label?: string;
  copiedLabel?: string;
  title?: string;
  copiedTitle?: string;
  variant?: ButtonVariant | 'icon';
  iconVariant?: IconButtonVariant;
  size?: ButtonSize;
  iconSize?: number;
  timeoutMs?: number;
  disabled?: boolean;
  className?: string;
  onCopied?: (text: string) => void;
  onCopyError?: (err: unknown) => void;
}

/**
 * Reusable copy-to-clipboard trigger that renders either a compact IconButton
 * or a full Button with brief copied confirmation state.
 */
export const CopyButton: React.FC<CopyButtonProps> = ({
  value,
  label,
  copiedLabel = 'Скопировано',
  title = 'Копировать',
  copiedTitle = 'Скопировано!',
  variant,
  iconVariant = 'ghost',
  size = 'sm',
  iconSize,
  timeoutMs = 2000,
  disabled = false,
  className = '',
  onCopied,
  onCopyError,
}) => {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;

    const text = typeof value === 'function' ? value() : value;
    if (!text) return;

    try {
      const ok = await copyToClipboard(text);
      if (!ok) {
        onCopyError?.(new Error('Clipboard copy failed'));
        return;
      }
      setCopied(true);
      onCopied?.(text);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), timeoutMs);
    } catch (err) {
      onCopyError?.(err);
    }
  };

  const effectiveIconSize = iconSize ?? (size === 'xs' ? 12 : size === 'lg' ? 16 : 13);
  const resolvedIcon = copied ? <Check size={effectiveIconSize} /> : <Copy size={effectiveIconSize} />;
  const isIconMode = variant === 'icon' || (!variant && !label);

  if (isIconMode) {
    return (
      <IconButton
        icon={resolvedIcon}
        variant={iconVariant}
        size={size as IconButtonSize}
        disabled={disabled}
        title={copied ? copiedTitle : title}
        onClick={handleClick}
        className={`${
          copied
            ? '!text-emerald-500 dark:!text-emerald-400 !bg-emerald-500/10'
            : ''
        } ${className}`}
      />
    );
  }

  return (
    <Button
      variant={(variant ?? 'secondary') as ButtonVariant}
      size={size}
      icon={resolvedIcon}
      disabled={disabled}
      title={copied ? copiedTitle : title}
      onClick={handleClick}
      className={`${
        copied
          ? '!text-emerald-600 dark:!text-emerald-400 !border-emerald-500/40'
          : ''
      } ${className}`}
    >
      {copied ? copiedLabel : label}
    </Button>
  );
};

CopyButton.displayName = 'CopyButton';
