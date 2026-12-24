import type { ReactNode } from 'react';
import type { FieldBaseProps } from './fieldUtils';

interface FieldShellProps extends FieldBaseProps {
  controlId?: string;
  labelId?: string;
  helperId?: string;
  errorId?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

export function FieldShell({
  label,
  helperText,
  error,
  controlId,
  labelId,
  helperId,
  errorId,
  required,
  className,
  children,
}: FieldShellProps) {
  return (
    <div className={['retro-field', className].filter(Boolean).join(' ')}>
      {label &&
        (controlId ? (
          <label htmlFor={controlId} className="retro-field-label">
            {label}
            {required && (
              <span aria-hidden="true" className="ml-1 text-closed-red">
                *
              </span>
            )}
          </label>
        ) : (
          <span id={labelId} className="retro-field-label">
            {label}
            {required && (
              <span aria-hidden="true" className="ml-1 text-closed-red">
                *
              </span>
            )}
          </span>
        ))}
      {children}
      {error && (
        <p id={errorId} role="alert" className="retro-field-error">
          {error}
        </p>
      )}
      {helperText && (
        <p id={helperId} className="retro-field-helper">
          {helperText}
        </p>
      )}
    </div>
  );
}
