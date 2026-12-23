import { useId } from 'react';

export interface FieldBaseProps {
  label?: string;
  helperText?: string;
  error?: string;
}

export function useFieldIds(
  explicitId?: string,
  hasHelper?: boolean,
  hasError?: boolean,
  ariaDescribedBy?: string,
) {
  const generatedId = useId();
  const baseId = explicitId ?? generatedId;
  const labelId = `${baseId}-label`;
  const helperId = hasHelper ? `${baseId}-helper` : undefined;
  const errorId = hasError ? `${baseId}-error` : undefined;
  const describedBy =
    [ariaDescribedBy, errorId, helperId].filter(Boolean).join(' ') || undefined;

  return { baseId, labelId, helperId, errorId, describedBy };
}
