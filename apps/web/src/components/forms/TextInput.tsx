import { useId, type ComponentPropsWithRef } from 'react';
import { buildDescribedBy } from './formHelpers';
import './forms.css';

export interface TextInputProps extends ComponentPropsWithRef<'input'> {
  label: string;
  helperText?: string;
  error?: string;
  wrapperClassName?: string;
}

export function TextInput({
  label,
  helperText,
  error,
  id,
  required,
  disabled,
  className,
  wrapperClassName,
  'aria-describedby': externalDescribedBy,
  'aria-invalid': externalInvalid,
  ref,
  ...props
}: TextInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;
  const hasError = Boolean(error);

  const describedBy =
    [externalDescribedBy, buildDescribedBy(helperId, errorId, Boolean(helperText), hasError)]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div className={['cq-field', wrapperClassName].filter(Boolean).join(' ')}>
      <label htmlFor={inputId} className="cq-field-label">
        <span>{label}</span>
        {required && (
          <span className="cq-field-required" aria-hidden="true">
            *
          </span>
        )}
      </label>

      <input
        {...props}
        ref={ref}
        id={inputId}
        required={required}
        disabled={disabled}
        aria-invalid={hasError ? true : externalInvalid}
        aria-describedby={describedBy}
        className={['cq-control', className].filter(Boolean).join(' ')}
      />

      {helperText && (
        <p id={helperId} className="cq-field-helper">
          {helperText}
        </p>
      )}

      {error && (
        <p id={errorId} role="alert" className="cq-field-error">
          {error}
        </p>
      )}
    </div>
  );
}

export default TextInput;
