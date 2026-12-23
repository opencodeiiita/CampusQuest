import { useId, type ComponentPropsWithRef } from 'react';
import { buildDescribedBy } from './formHelpers';
import './forms.css';

export interface TextAreaProps extends ComponentPropsWithRef<'textarea'> {
  label: string;
  helperText?: string;
  error?: string;
  wrapperClassName?: string;
}

export function TextArea({
  label,
  helperText,
  error,
  id,
  rows = 4,
  required,
  disabled,
  className,
  wrapperClassName,
  'aria-describedby': externalDescribedBy,
  'aria-invalid': externalInvalid,
  ref,
  ...props
}: TextAreaProps) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const helperId = `${textareaId}-helper`;
  const errorId = `${textareaId}-error`;
  const hasError = Boolean(error);

  const describedBy =
    [externalDescribedBy, buildDescribedBy(helperId, errorId, Boolean(helperText), hasError)]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div className={['cq-field', wrapperClassName].filter(Boolean).join(' ')}>
      <label htmlFor={textareaId} className="cq-field-label">
        <span>{label}</span>
        {required && (
          <span className="cq-field-required" aria-hidden="true">
            *
          </span>
        )}
      </label>

      <textarea
        {...props}
        ref={ref}
        id={textareaId}
        rows={rows}
        required={required}
        disabled={disabled}
        aria-invalid={hasError ? true : externalInvalid}
        aria-describedby={describedBy}
        className={['cq-control cq-textarea', className].filter(Boolean).join(' ')}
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

export default TextArea;
