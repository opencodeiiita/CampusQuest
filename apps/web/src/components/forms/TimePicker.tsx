import { useId, useRef, useState, type ComponentPropsWithRef, type KeyboardEvent } from 'react';
import { playSfx } from '../../lib/audio';
import { Field, type FieldOptions } from './Field';
import { HALF_HOURS, describedBy, isTime, moveFocus, parseTime, stepTime } from './formUtils';

type NativeInputProps = Omit<
  ComponentPropsWithRef<'input'>,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'readOnly'
>;

export interface TimePickerProps extends NativeInputProps, FieldOptions {
  /**
   * 24-hour "HH:MM", or '' when there's no valid time. Mistyped text stays in the field while this
   * is '', so to wipe it when a form resets, give the picker a new `key`.
   */
  value: string;
  /** Only ever called with a valid "HH:MM" or ''. */
  onChange: (value: string) => void;
}

interface Draft {
  text: string;
  /** The value this text belongs to. If the parent sets another one, the text is dropped. */
  value: string;
  /** False while someone is still typing, so "2" isn't an error on the way to "21:00". */
  isDone: boolean;
}

export function TimePicker({
  id,
  label,
  hideLabel,
  helperText,
  error,
  className,
  value,
  onChange,
  disabled,
  onBlur,
  onKeyDown,
  ...props
}: TimePickerProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const listId = `${inputId}-list`;
  const boxRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [savedDraft, setDraft] = useState<Draft | null>(null);

  const draft = savedDraft?.value === value ? savedDraft : null;
  const text = draft?.text ?? value;
  const isInvalid = draft
    ? draft.isDone && text.trim() !== '' && parseTime(text) === null
    : value !== '' && !isTime(value);
  const shownError = isInvalid ? 'Use a 24-hour time like 09:30' : error;

  const emit = (next: string) => {
    if (next !== value) onChange(next);
  };

  const handleType = (typed: string) => {
    const isDone = /^\s*(\d{1,2}:\d{2}|\d{4})?\s*$/.test(typed);
    const next = isDone ? (parseTime(typed) ?? '') : value;
    setDraft({ text: typed, value: next, isDone });
    emit(next);
  };

  const finishTyping = () => {
    if (!draft) return;
    const time = parseTime(text);
    setDraft(time ? null : { text, value: '', isDone: true });
    emit(time ?? '');
  };

  const pick = (time: string) => {
    setDraft(null);
    emit(time);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === 'Enter') {
      finishTyping();
    } else if (event.key === 'ArrowDown' && event.altKey) {
      event.preventDefault();
      listRef.current?.showPopover?.();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const time = parseTime(text);
      pick(time ? stepTime(time, event.key === 'ArrowUp' ? 'next' : 'previous') : '09:00');
    }
  };

  // Opens at the current time, or at 09:00 when there isn't one.
  const focusCurrentTime = () => {
    const list = listRef.current;
    const time = parseTime(text) ?? '09:00';
    const option = list?.children[HALF_HOURS.filter((slot) => slot <= time).length - 1];
    if (!list || !(option instanceof HTMLElement)) return;
    list.scrollTop = option.offsetTop - (list.clientHeight - option.offsetHeight) / 2;
    option.focus({ preventScroll: true });
  };

  return (
    <Field
      id={inputId}
      label={label}
      hideLabel={hideLabel}
      helperText={helperText}
      error={shownError}
      required={props.required}
      className={className}
    >
      <div
        ref={boxRef}
        className="form-box form-time"
        data-invalid={shownError ? true : undefined}
        data-disabled={disabled || undefined}
      >
        <input
          placeholder="HH:MM"
          inputMode="numeric"
          autoComplete="off"
          // Stops the browser from submitting a form while the text isn't a time.
          pattern="([01][0-9]|2[0-3]):[0-5][0-9]"
          {...props}
          id={inputId}
          type="text"
          disabled={disabled}
          value={text}
          aria-invalid={shownError ? true : props['aria-invalid']}
          aria-describedby={describedBy(
            inputId,
            { error: shownError, helperText },
            props['aria-describedby'],
          )}
          onChange={(event) => handleType(event.target.value)}
          onBlur={(event) => {
            finishTyping();
            onBlur?.(event);
          }}
          onKeyDown={handleKeyDown}
        />
        {text && !disabled && (
          <button
            type="button"
            className="form-time-clear"
            aria-label={`Clear ${label}`}
            onClick={() => {
              playSfx('click');
              pick('');
              boxRef.current?.querySelector('input')?.focus();
            }}
          >
            <svg viewBox="0 0 8 7" aria-hidden="true">
              <path d="M0 0h2v1h1v1h2V1h1V0h2v1H7v1H6v1H5v1h1v1h1v1h1v1H6V6H5V5H3v1H2v1H0V6h1V5h1V4h1V3H2V2H1V1H0z" />
            </svg>
          </button>
        )}
        <button
          type="button"
          className="form-time-toggle"
          aria-label={`Show times for ${label}`}
          aria-haspopup="listbox"
          disabled={disabled}
          popoverTarget={listId}
        >
          <svg viewBox="0 0 16 16" fillRule="evenodd" aria-hidden="true">
            <path d="M4 0h8v2h2v2h2v8h-2v2h-2v2H4v-2H2v-2H0V4h2V2h2zM4 4H2v8h2v2h8v-2h2V4h-2V2H4zM7 4h2v4h3v2H7z" />
          </svg>
        </button>

        <div
          ref={listRef}
          id={listId}
          popover="auto"
          role="listbox"
          aria-label={label}
          className="form-time-list"
          onBeforeToggle={(event) => {
            if (event.newState === 'open') setIsOpen(true);
          }}
          onToggle={(event) => {
            if (event.newState === 'open') focusCurrentTime();
            else setIsOpen(false);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Tab') listRef.current?.hidePopover();
            else moveFocus(event, 2);
          }}
        >
          {isOpen &&
            HALF_HOURS.map((time) => (
              <button
                key={time}
                type="button"
                role="option"
                className="font-pixel"
                aria-selected={time === value}
                tabIndex={-1}
                onClick={() => {
                  if (time !== value) playSfx('click');
                  pick(time);
                  listRef.current?.hidePopover();
                }}
              >
                {time}
              </button>
            ))}
        </div>
      </div>
    </Field>
  );
}
