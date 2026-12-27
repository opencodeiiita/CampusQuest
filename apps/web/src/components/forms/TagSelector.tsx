import { useId, useRef, type KeyboardEvent } from 'react';
import { playSfx } from '../../lib/audio';
import './forms.css';

export interface TagOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface TagSelectorProps {
  label: string;
  options: readonly (string | TagOption)[];
  value: readonly string[];
  onChange: (nextValue: string[]) => void;
  multiple?: boolean;
  maxSelected?: number;
  disabled?: boolean;
  helperText?: string;
  error?: string;
  id?: string;
  className?: string;
}

function normalizeOption(option: string | TagOption): TagOption {
  return typeof option === 'string' ? { value: option, label: option } : option;
}

function triggerClickSfx(): void {
  try {
    playSfx('click');
  } catch {
    // Audio failures must never block selection state updates.
  }
}

export function TagSelector({
  label,
  options,
  value,
  onChange,
  multiple = true,
  maxSelected,
  disabled = false,
  helperText,
  error,
  id,
  className,
}: TagSelectorProps) {
  const generatedId = useId();
  const groupId = id ?? generatedId;
  const labelId = `${groupId}-label`;
  const helperId = helperText ? `${groupId}-helper` : undefined;
  const errorId = error ? `${groupId}-error` : undefined;
  const describedBy = [errorId, helperId].filter(Boolean).join(' ') || undefined;

  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const normalizedOptions = options.map(normalizeOption);
  const selectedSet = new Set(value);
  const limitReached = multiple && maxSelected !== undefined && value.length >= maxSelected;

  function toggleOption(option: TagOption) {
    if (disabled || option.disabled) return;

    const isSelected = selectedSet.has(option.value);

    if (!multiple) {
      const next = isSelected ? [] : [option.value];
      triggerClickSfx();
      onChange(next);
      return;
    }

    if (isSelected) {
      const next = value.filter((item) => item !== option.value);
      triggerClickSfx();
      onChange(next);
      return;
    }

    if (limitReached) {
      return;
    }

    triggerClickSfx();
    onChange([...value, option.value]);
  }

  function focusEnabledChip(startIndex: number, step: 1 | -1) {
    const count = normalizedOptions.length;
    if (count === 0) return;

    for (let offset = 1; offset <= count; offset++) {
      const candidateIndex = (startIndex + step * offset + count) % count;
      const candidate = normalizedOptions[candidateIndex];
      if (candidate && !disabled && !candidate.disabled) {
        chipRefs.current[candidateIndex]?.focus();
        return;
      }
    }
  }

  function handleChipKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        event.preventDefault();
        focusEnabledChip(index, 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        event.preventDefault();
        focusEnabledChip(index, -1);
        break;
      case 'Home': {
        event.preventDefault();
        const firstIndex = normalizedOptions.findIndex((item) => !disabled && !item.disabled);
        if (firstIndex >= 0) chipRefs.current[firstIndex]?.focus();
        break;
      }
      case 'End': {
        event.preventDefault();
        for (let i = normalizedOptions.length - 1; i >= 0; i--) {
          const item = normalizedOptions[i];
          if (item && !disabled && !item.disabled) {
            chipRefs.current[i]?.focus();
            break;
          }
        }
        break;
      }
    }
  }

  return (
    <div className={['cq-field', className].filter(Boolean).join(' ')}>
      <div className="cq-field-header">
        <span id={labelId} className="cq-form-label font-pixel">
          {label}
        </span>
        {multiple && maxSelected !== undefined && (
          <span className="cq-form-meta" aria-live="polite">
            {value.length}/{maxSelected} selected
          </span>
        )}
      </div>

      <div
        id={groupId}
        role="group"
        aria-labelledby={labelId}
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        data-error={error ? 'true' : undefined}
        className="cq-chip-group"
      >
        {normalizedOptions.map((option, index) => {
          const isSelected = selectedSet.has(option.value);
          const isHardDisabled = disabled || Boolean(option.disabled);
          const isBlockedByMax = !isSelected && limitReached;

          return (
            <button
              key={option.value}
              ref={(el) => {
                chipRefs.current[index] = el;
              }}
              type="button"
              disabled={isHardDisabled}
              aria-pressed={isSelected}
              aria-disabled={isBlockedByMax || undefined}
              className="cq-chip"
              onClick={() => toggleOption(option)}
              onKeyDown={(event) => handleChipKeyDown(event, index)}
            >
              <span className="cq-chip-check font-pixel" aria-hidden="true">
                {isSelected ? '✓' : ''}
              </span>
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>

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
}

export default TagSelector;
