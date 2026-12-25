import { useId, useState } from 'react';
import { playSfx } from '../../lib/audio';
import { Field, type FieldOptions } from './Field';
import { describedBy, moveFocus } from './formUtils';

export interface TagOption<T extends string = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

interface TagSelectorBaseProps<T extends string> extends FieldOptions {
  id?: string;
  className?: string;
  options: readonly TagOption<T>[];
  disabled?: boolean;
  required?: boolean;
}

interface MultiSelectProps<T extends string> extends TagSelectorBaseProps<T> {
  multiple?: true;
  value: readonly T[];
  onChange: (value: T[]) => void;
  maxSelected?: number;
}

interface SingleSelectProps<T extends string> extends TagSelectorBaseProps<T> {
  multiple: false;
  value: T | null;
  onChange: (value: T | null) => void;
  maxSelected?: never;
}

export type TagSelectorProps<T extends string = string> =
  MultiSelectProps<T> | SingleSelectProps<T>;

export function TagSelector<T extends string>(props: TagSelectorProps<T>) {
  const { label, hideLabel, helperText, error, options, maxSelected, disabled, required } = props;
  const autoId = useId();
  const id = props.id ?? autoId;
  const [lastFocused, setLastFocused] = useState<T | null>(null);

  const selected: readonly T[] =
    props.multiple !== false ? props.value : props.value === null ? [] : [props.value];
  const isFull = maxSelected !== undefined && selected.length >= maxSelected;

  // Tab enters the group once, then the arrow keys take over.
  const enabled = options.filter((option) => !option.disabled);
  const tabStop =
    enabled.find((option) => option.value === lastFocused) ??
    enabled.find((option) => selected.includes(option.value)) ??
    enabled[0];

  const toggle = (value: T) => {
    const isSelected = selected.includes(value);
    if (isFull && !isSelected) return;
    playSfx('click');
    if (props.multiple === false) {
      props.onChange(isSelected ? null : value);
    } else {
      props.onChange(isSelected ? selected.filter((tag) => tag !== value) : [...selected, value]);
    }
  };

  return (
    <Field
      group
      id={id}
      label={label}
      hideLabel={hideLabel}
      helperText={helperText}
      error={error}
      required={required}
      className={props.className}
      labelAside={
        maxSelected !== undefined && (
          <span className="form-count" aria-live="polite">
            {selected.length} of {maxSelected} selected
          </span>
        )
      }
    >
      <div
        role="group"
        id={id}
        className="form-tags"
        aria-labelledby={`${id}-label`}
        aria-describedby={describedBy(id, { error, helperText })}
        data-invalid={error ? true : undefined}
        onKeyDown={moveFocus}
      >
        {options.map((option) => {
          const isSelected = selected.includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              className="form-tag font-pixel"
              aria-pressed={isSelected}
              // Tags over the cap stay focusable, so the keyboard doesn't skip or lose its place.
              aria-disabled={(isFull && !isSelected) || undefined}
              disabled={disabled || option.disabled}
              tabIndex={option === tabStop ? 0 : -1}
              onFocus={() => setLastFocused(option.value)}
              onClick={() => toggle(option.value)}
            >
              <svg className="form-tag-mark" viewBox="0 0 8 8" aria-hidden="true">
                <path d="M6 1h2v2H7v1H6v1H5v1H4v1H3V6H2V5H1V3h2v1h1V3h1V2h1z" />
              </svg>
              {option.label}
            </button>
          );
        })}
      </div>
    </Field>
  );
}
