import { useRef, useState, type KeyboardEvent } from 'react';
import { playSfx } from '../../lib/audio';
import { FieldShell } from './FieldShell';
import { useFieldIds, type FieldBaseProps } from './fieldUtils';

export interface TagOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface TagSelectorBaseProps extends FieldBaseProps {
  options: readonly TagOption[];
  disabled?: boolean;
  id?: string;
  className?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

export type TagSelectorProps = TagSelectorBaseProps &
  (
    | {
        multiple?: true;
        value: string[];
        onChange: (value: string[]) => void;
        maxSelected?: number;
      }
    | {
        multiple: false;
        value: string | null;
        onChange: (value: string | null) => void;
        maxSelected?: never;
      }
  );

export default function TagSelector(props: TagSelectorProps) {
  const {
    options,
    label,
    helperText,
    error,
    disabled = false,
    id,
    className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  } = props;

  const isMultiple = props.multiple !== false;
  const { labelId, helperId, errorId, describedBy } = useFieldIds(
    id,
    Boolean(helperText),
    Boolean(error),
  );

  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const enabledIndices = options.reduce<number[]>((acc, opt, index) => {
    if (!disabled && !opt.disabled) acc.push(index);
    return acc;
  }, []);

  function isSelected(optionValue: string): boolean {
    if (isMultiple) {
      return (props.value as string[]).includes(optionValue);
    }
    return props.value === optionValue;
  }

  const [activeIndex, setActiveIndex] = useState<number>(() => {
    const firstSelected = enabledIndices.find((i) => {
      const opt = options[i];
      return opt ? isSelected(opt.value) : false;
    });
    return firstSelected ?? enabledIndices[0] ?? -1;
  });

  const effectiveActiveIndex = enabledIndices.includes(activeIndex)
    ? activeIndex
    : (enabledIndices[0] ?? -1);

  function canToggle(option: TagOption): boolean {
    if (disabled || option.disabled) return false;
    if (isMultiple) {
      const selectedValues = props.value as string[];
      const alreadySelected = selectedValues.includes(option.value);
      if (
        !alreadySelected &&
        props.maxSelected !== undefined &&
        selectedValues.length >= props.maxSelected
      ) {
        return false;
      }
    }
    return true;
  }

  function handleToggle(option: TagOption, index: number) {
    setActiveIndex(index);
    if (!canToggle(option)) return;

    if (isMultiple) {
      const selectedValues = props.value as string[];
      const onMultiChange = props.onChange as (next: string[]) => void;
      const next = selectedValues.includes(option.value)
        ? selectedValues.filter((v) => v !== option.value)
        : [...selectedValues, option.value];
      onMultiChange(next);
    } else {
      const onSingleChange = props.onChange as (next: string | null) => void;
      const next = props.value === option.value ? null : option.value;
      onSingleChange(next);
    }

    playSfx('click');
  }

  function focusChip(nextIndex: number | undefined) {
    if (nextIndex === undefined) return;
    setActiveIndex(nextIndex);
    chipRefs.current[nextIndex]?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) {
    if (enabledIndices.length === 0) return;
    const pos = enabledIndices.indexOf(currentIndex);
    if (pos === -1) return;

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown': {
        event.preventDefault();
        focusChip(enabledIndices[(pos + 1) % enabledIndices.length]);
        break;
      }
      case 'ArrowLeft':
      case 'ArrowUp': {
        event.preventDefault();
        focusChip(enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length]);
        break;
      }
      case 'Home': {
        event.preventDefault();
        focusChip(enabledIndices[0]);
        break;
      }
      case 'End': {
        event.preventDefault();
        focusChip(enabledIndices[enabledIndices.length - 1]);
        break;
      }
    }
  }

  return (
    <FieldShell
      label={label}
      helperText={helperText}
      error={error}
      labelId={labelId}
      helperId={helperId}
      errorId={errorId}
      className={className}
    >
      <div
        role="group"
        aria-labelledby={label ? labelId : ariaLabelledBy}
        aria-label={label ? undefined : ariaLabel}
        aria-describedby={describedBy}
        aria-disabled={disabled || undefined}
        data-invalid={error ? 'true' : undefined}
        className="flex flex-wrap gap-2"
      >
        {options.map((option, index) => {
          const selected = isSelected(option.value);
          const chipDisabled = disabled || Boolean(option.disabled);
          const limitBlocked =
            !chipDisabled &&
            isMultiple &&
            !selected &&
            props.maxSelected !== undefined &&
            (props.value as string[]).length >= props.maxSelected;

          return (
            <button
              key={option.value}
              ref={(el) => {
                chipRefs.current[index] = el;
              }}
              type="button"
              disabled={chipDisabled}
              aria-pressed={selected}
              aria-disabled={limitBlocked || undefined}
              tabIndex={!chipDisabled && index === effectiveActiveIndex ? 0 : -1}
              onClick={() => handleToggle(option, index)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className="retro-tag-chip"
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </FieldShell>
  );
}
