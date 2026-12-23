import type { ComponentPropsWithRef } from 'react';
import { FieldShell } from './FieldShell';
import { useFieldIds, type FieldBaseProps } from './fieldUtils';

export interface TextAreaProps extends ComponentPropsWithRef<'textarea'>, FieldBaseProps {}

export default function TextArea({
  label,
  helperText,
  error,
  id,
  rows = 4,
  className,
  'aria-describedby': ariaDescribedBy,
  ...props
}: TextAreaProps) {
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
      <textarea
        {...props}
        id={baseId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        data-invalid={error ? 'true' : undefined}
        className={['retro-field-control resize-y', className].filter(Boolean).join(' ')}
      />
    </FieldShell>
  );
}
