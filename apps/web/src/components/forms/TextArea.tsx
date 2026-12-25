import { useId, type ComponentPropsWithRef } from 'react';
import { Field, type FieldOptions } from './Field';
import { describedBy } from './formUtils';

export interface TextAreaProps extends ComponentPropsWithRef<'textarea'>, FieldOptions {}

export function TextArea({
  id,
  label,
  hideLabel,
  helperText,
  error,
  className,
  ...props
}: TextAreaProps) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <Field
      id={inputId}
      label={label}
      hideLabel={hideLabel}
      helperText={helperText}
      error={error}
      required={props.required}
      className={className}
    >
      <textarea
        {...props}
        id={inputId}
        className="form-box form-control"
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={describedBy(inputId, { error, helperText }, props['aria-describedby'])}
      />
    </Field>
  );
}
