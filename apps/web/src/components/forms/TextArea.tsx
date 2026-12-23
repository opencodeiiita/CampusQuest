import { useId, type ComponentPropsWithRef } from 'react';

interface TextAreaProps extends ComponentPropsWithRef<'textarea'> {
  label: string;
  helperText?: string;
  error?: string;
}

export function TextArea({
  label,
  helperText,
  error,
  id,
  rows = 4,
  className = '',
  ...props
}: TextAreaProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;

  const describedBy =
    [props['aria-describedby'], helperText ? helperId : undefined, error ? errorId : undefined]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={inputId} className="font-pixel text-xs">
        {label}
      </label>

      <textarea
        {...props}
        id={inputId}
        rows={rows}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={describedBy}
        className={`w-full min-w-0 resize-y border-2 bg-card px-3 py-2 text-ink
    disabled:cursor-not-allowed disabled:opacity-60 enabled:hover:bg-surface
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
