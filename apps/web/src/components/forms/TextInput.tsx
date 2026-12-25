import { forwardRef, useId, type ComponentPropsWithRef } from 'react';
import './forms.css';

export interface TextInputProps extends Omit<ComponentPropsWithRef<'input'>, 'type'> {
  label: string;
  type?: 'text' | 'number';
  helperText?: string;
  error?: string;
  containerClassName?: string;
}

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  {
    label,
    type = 'text',
    helperText,
    error,
    id,
    disabled = false,
    className,
    containerClassName,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = helperText ? `${inputId}-helper` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [ariaDescribedBy, errorId, helperId].filter(Boolean).join(' ') || undefined;
  const isInvalid = Boolean(error) || ariaInvalid === true || ariaInvalid === 'true';

  return (
    <div className={['cq-field', containerClassName].filter(Boolean).join(' ')}>
      <label htmlFor={inputId} className="cq-form-label font-pixel">
        {label}
      </label>
      <input
        {...props}
        ref={ref}
        id={inputId}
        type={type}
        disabled={disabled}
        aria-invalid={isInvalid || undefined}
        aria-describedby={describedBy}
        className={['cq-control', className].filter(Boolean).join(' ')}
      />
      {error && (
        <p id={errorId} role="alert" className="cq-error">
          <span className="cq-error-badge font-pixel" aria-hidden="true">
            !
          </span>
          <span>{error}</span>
        </p>
      )}
      {helperText && (
        <p id={helperId} className="cq-helper">
          {helperText}
        </p>
      )}
    </div>
  );
});

export default TextInput;
