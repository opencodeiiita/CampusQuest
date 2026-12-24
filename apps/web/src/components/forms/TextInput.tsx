import type { ComponentPropsWithRef } from 'react';
import { FieldShell } from './FieldShell';
import { useFieldIds, type FieldBaseProps } from './fieldUtils';

export interface TextInputProps extends ComponentPropsWithRef<'input'>, FieldBaseProps {}

export default function TextInput({
  label,
  helperText,
  error,
  id,
  className,
  'aria-describedby': ariaDescribedBy,
  ...props
}: TextInputProps) {
  const { baseId, helperId, errorId, describedBy } = useFieldIds(
    id,
    Boolean(helperText),
    Boolean(error),
    ariaDescribedBy,
  );

  return (
    <FieldShell
      label={label}
      helperText={helperText}
      error={error}
      controlId={baseId}
      helperId={helperId}
      errorId={errorId}
      required={props.required}
    >
      <input
        {...props}
        id={baseId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        data-invalid={error ? 'true' : undefined}
        className={['retro-field-control', className].filter(Boolean).join(' ')}
      />
    </FieldShell>
  );
}
