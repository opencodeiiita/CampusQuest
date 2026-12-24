import { useId, useRef, type KeyboardEvent } from 'react';
import { playSfx } from '../../lib/audio';
import { buildDescribedBy, nextFocusableIndex, toggleTagSelection } from './formHelpers';
import './forms.css';

export interface TagOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface TagSelectorProps {
  label?: string;
  options: readonly TagOption[];
  value: readonly string[];
  onChange: (next: string[]) => void;
  multiple?: boolean;
  maxSelected?: number;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  className?: string;
}

export function TagSelector({
  label,
  options,
  value,
  onChange,
  multiple = true,
  maxSelected,
  helperText,
  error,
  disabled = false,
  required = false,
  id,
  className,
}: TagSelectorProps) {
  const generatedId = useId();
  const baseId = id ?? generatedId;
  const labelId = `${baseId}-label`;
  const helperId = `${baseId}-helper`;
  const errorId = `${baseId}-error`;
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const hasError = Boolean(error);

  const describedBy = buildDescribedBy(helperId, errorId, Boolean(helperText), hasError);
  const atLimit = multiple && maxSelected !== undefined && value.length >= maxSelected;
  const disabledFlags = options.map((opt) => disabled || Boolean(opt.disabled));

  function handleToggle(option: TagOption) {
    if (disabled || option.disabled) return;
    const { next, changed } = toggleTagSelection(value, option.value, {
      multiple,
      maxSelected,
    });
    if (!changed) return;
    playSfx('click');
    onChange(next);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const nextIndex = nextFocusableIndex(index, event.key, disabledFlags);
    if (nextIndex === null) return;
    event.preventDefault();
    buttonRefs.current[nextIndex]?.focus();
  }

  return (
    <div id={baseId} className={['cq-field', className].filter(Boolean).join(' ')}>
      {(label || (multiple && maxSelected !== undefined)) && (
        <div className="cq-tag-header">
          {label && (
            <span id={labelId} className="cq-field-label">
              <span>{label}</span>
              {required && (
                <span className="cq-field-required" aria-hidden="true">
                  *
                </span>
              )}
            </span>
          )}
          {multiple && maxSelected !== undefined && (
            <span className="cq-tag-counter">
              {value.length}/{maxSelected}
            </span>
          )}
        </div>
      )}

      <div
        role="group"
        aria-labelledby={label ? labelId : undefined}
        aria-describedby={describedBy}
        data-invalid={hasError ? 'true' : undefined}
        data-disabled={disabled ? 'true' : undefined}
        className="cq-tag-group"
      >
        {options.map((option, index) => {
          const isSelected = value.includes(option.value);
          const isOptionDisabled = disabled || Boolean(option.disabled);
          const isCappedOut = !isOptionDisabled && atLimit && !isSelected;

          return (
            <button
              key={option.value}
              ref={(el) => {
                buttonRefs.current[index] = el;
              }}
              type="button"
              aria-pressed={isSelected}
              disabled={isOptionDisabled}
              aria-disabled={isCappedOut ? true : undefined}
              onClick={() => handleToggle(option)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className="cq-tag-chip"
            >
              {isSelected && <span aria-hidden="true">✓</span>}
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>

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

export default TagSelector;
