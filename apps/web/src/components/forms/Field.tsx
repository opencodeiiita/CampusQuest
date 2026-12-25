import type { ReactNode } from 'react';
import './forms.css';

/** Props shared by every form component. */
export interface FieldOptions {
  label: string;
  /** Keeps the label for screen readers only, e.g. when a table header already shows it. */
  hideLabel?: boolean;
  helperText?: string;
  error?: string;
}

interface FieldProps extends FieldOptions {
  id: string;
  required?: boolean;
  className?: string;
  /** Set for a group of buttons, which is labelled by id because it has no single input. */
  group?: boolean;
  labelAside?: ReactNode;
  children: ReactNode;
}

export function Field({
  id,
  label,
  hideLabel,
  helperText,
  error,
  required,
  className,
  group,
  labelAside,
  children,
}: FieldProps) {
  const labelProps = {
    className: ['form-label font-pixel', hideLabel && 'sr-only'].filter(Boolean).join(' '),
    'data-required': required || undefined,
  };

  return (
    <div className={['form-field', className].filter(Boolean).join(' ')}>
      <div className="form-label-row">
        {group ? (
          <span {...labelProps} id={`${id}-label`}>
            {label}
            {required && <span className="sr-only"> (required)</span>}
          </span>
        ) : (
          <label {...labelProps} htmlFor={id}>
            {label}
          </label>
        )}
        {labelAside}
      </div>
      {children}
      <div aria-live="polite">
        {error && (
          <p id={`${id}-error`} className="form-message form-error">
            {error}
          </p>
        )}
      </div>
      {helperText && (
        <p id={`${id}-helper`} className="form-message">
          {helperText}
        </p>
      )}
    </div>
  );
}
