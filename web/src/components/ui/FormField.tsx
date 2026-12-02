import React from 'react';

export interface FormFieldProps {
  label?: React.ReactNode;
  htmlFor?: string;
  required?: boolean;
  rightSlot?: React.ReactNode;
  hint?: React.ReactNode;
  description?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
  className?: string;
  labelClassName?: string;
}

/**
 * Standard vertical form field layout uniting label, required indicator,
 * right helper slot, embedded control, validation error, and hint text.
 */
export const FormField: React.FC<FormFieldProps> = ({
  label,
  htmlFor,
  required = false,
  rightSlot,
  hint,
  description,
  error,
  children,
  className = '',
  labelClassName = '',
}) => {
  const helperText = hint ?? description;

  return (
    <div className={`space-y-1.5 w-full ${className}`}>
      {(label || rightSlot) && (
        <div className="flex items-center justify-between gap-2">
          {label ? (
            <label
              htmlFor={htmlFor}
              className={`block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider ${labelClassName}`}
            >
              {label}
              {required && <span className="text-red-500 ml-1" aria-hidden="true">*</span>}
            </label>
          ) : (
            <span />
          )}
          {rightSlot && <div className="shrink-0 text-[11px] text-[var(--text-muted)]">{rightSlot}</div>}
        </div>
      )}

      {children}

      {error && <p className="text-[11px] text-red-500 font-medium">{error}</p>}
      {helperText && !error && (
        <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
          {helperText}
        </p>
      )}
    </div>
  );
};

FormField.displayName = 'FormField';
