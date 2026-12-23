import type { KeyboardEvent } from 'react';
import { playSfx } from '../../lib/audio';

interface TagOption {
  label: string;
  value: string;
  disabled?: boolean;
}

interface TagSelectorProps {
  label: string;
  options: TagOption[];
  value: string[];
  onChange: (value: string[]) => void;
  mode?: 'single' | 'multiple';
  maxSelected?: number;
  disabled?: boolean;
}

export function TagSelector({
  label,
  options,
  value,
  onChange,
  mode = 'multiple',
  maxSelected,
  disabled = false,
}: TagSelectorProps) {
  const limit =
    maxSelected === undefined || !Number.isFinite(maxSelected)
      ? Infinity
      : Math.max(0, Math.floor(maxSelected));

  function isBlocked(option: TagOption) {
    if (disabled || option.disabled) {
      return true;
    }

    if (value.includes(option.value)) {
      return false;
    }

    return limit === 0 ||
      (mode === 'multiple' && value.length >= limit);
  }

  function toggleTag(option: TagOption) {
    if (isBlocked(option)) {
      return;
    }

    let nextValue: string[];

    if (value.includes(option.value)) {
      nextValue = value.filter(
        (item) => item !== option.value
      );
    } else if (mode === 'single') {
      nextValue = [option.value];
    } else {
      nextValue = [...value, option.value];
    }

    onChange(nextValue);
    playSfx('click');
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const buttons = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>(
        'button:not(:disabled)'
      )
    );

    const currentIndex = buttons.findIndex(
      (button) => button === event.target
    );

    if (currentIndex === -1 || buttons.length === 0) {
      return;
    }

    let nextIndex: number;

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        nextIndex = (currentIndex + 1) % buttons.length;
        break;

      case 'ArrowLeft':
      case 'ArrowUp':
        nextIndex =
          (currentIndex - 1 + buttons.length) % buttons.length;
        break;

      case 'Home':
        nextIndex = 0;
        break;

      case 'End':
        nextIndex = buttons.length - 1;
        break;

      default:
        return;
    }

    event.preventDefault();
    buttons[nextIndex]?.focus();
  }

  return (
    <fieldset
      disabled={disabled}
      className="min-w-0 border-0 p-0"
    >
      <legend className="font-pixel mb-3 text-xs text-ink">
        {label}
      </legend>

      <div
        className="flex flex-wrap gap-2"
        onKeyDown={handleKeyDown}
      >
        {options.map((option) => {
          const selected = value.includes(option.value);

          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              disabled={isBlocked(option)}
              onClick={() => toggleTag(option)}
              className={`min-h-10 max-w-full cursor-pointer
                break-words border-2 border-pixel px-3 py-2
                text-sm font-medium
                shadow-[2px_2px_var(--shadow)]
                enabled:hover:brightness-95
                disabled:cursor-not-allowed
                disabled:opacity-60
                ${
                  selected
                    ? 'bg-[var(--sunlight)] text-[var(--on-sunlight)]'
                    : 'bg-card text-ink'
                }`}
            >
              {selected && <span aria-hidden="true">✓ </span>}
              {option.label}
            </button>
          );
        })}
      </div>

      {mode === 'multiple' && Number.isFinite(limit) && (
        <p
          aria-live="polite"
          className="mt-2 text-sm text-muted"
        >
          {value.length}/{limit} selected
        </p>
      )}
    </fieldset>
  );
}