import { useId, type ComponentPropsWithRef } from 'react';

interface TextInputProps extends ComponentPropsWithRef<'input'> {
  label: string;
  helperText?: string;
  error?: string;
}

export function TextInput({
  label,
  helperText,
  error,
  id,
  className = '',
  ...props
}: TextInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;

  const describedBy = [
    props['aria-describedby'],
    helperText ? helperId : undefined,
    error ? errorId : undefined,
  ].filter(Boolean).join(' ') || undefined;

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={inputId} className="font-pixel text-xs">
        {label}
      </label>

      <input
        {...props}
        id={inputId}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={describedBy}
        className={`w-full min-w-0 border-2 bg-card px-3 py-2 text-ink
          enabled:hover:bg-surface
          disabled:cursor-not-allowed disabled:opacity-60
          ${error ? 'border-closed-red' : 'border-pixel'}
          ${className}`}
      />

      {helperText && (
        <p id={helperId} className="text-sm text-muted">
          {helperText}
        </p>
      )}

      {error && (
        <p id={errorId} className="text-sm text-closed-red">
          {error}
        </p>
      )}
    </div>
  );
}