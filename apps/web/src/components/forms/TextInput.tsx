import { useId, type ComponentPropsWithRef } from 'react';
import { Field, type FieldOptions } from './Field';
import { describedBy } from './formUtils';

export interface TextInputProps extends ComponentPropsWithRef<'input'>, FieldOptions {}

export function TextInput({
  id,
  label,
  hideLabel,
  helperText,
  error,
  className,
  ...props
}: TextInputProps) {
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
      <input
        {...props}
        id={inputId}
        className="form-box form-control"
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={describedBy(inputId, { error, helperText }, props['aria-describedby'])}
      />
    </Field>
  );
}
