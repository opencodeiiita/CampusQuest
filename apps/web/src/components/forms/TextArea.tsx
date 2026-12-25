import { forwardRef, useId, type ComponentPropsWithRef } from 'react';
import './forms.css';

export interface TextAreaProps extends ComponentPropsWithRef<'textarea'> {
  label: string;
  helperText?: string;
  error?: string;
  containerClassName?: string;
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  {
    label,
    helperText,
    error,
    id,
    rows = 4,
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
  const textareaId = id ?? generatedId;
  const helperId = helperText ? `${textareaId}-helper` : undefined;
  const errorId = error ? `${textareaId}-error` : undefined;
  const describedBy = [ariaDescribedBy, errorId, helperId].filter(Boolean).join(' ') || undefined;
  const isInvalid = Boolean(error) || ariaInvalid === true || ariaInvalid === 'true';

  return (
    <div className={['cq-field', containerClassName].filter(Boolean).join(' ')}>
      <label htmlFor={textareaId} className="cq-form-label font-pixel">
        {label}
      </label>
      <textarea
        {...props}
        ref={ref}
        id={textareaId}
        rows={rows}
        disabled={disabled}
        aria-invalid={isInvalid || undefined}
        aria-describedby={describedBy}
        className={['cq-control cq-textarea', className].filter(Boolean).join(' ')}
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

export default TextArea;
