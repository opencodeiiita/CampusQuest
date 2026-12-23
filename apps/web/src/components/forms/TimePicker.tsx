import { useId } from 'react';

interface TimePickerProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}

const hours = Array.from(
  { length: 24 },
  (_, index) => String(index).padStart(2, '0')
);

const minutes = Array.from(
  { length: 60 },
  (_, index) => String(index).padStart(2, '0')
);

const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export function TimePicker({
  label,
  value,
  onChange,
  error,
  disabled = false,
}: TimePickerProps) {
  const id = useId();

  const isValid = timePattern.test(value);

  const [hour, minute] = isValid
    ? value.split(':')
    : ['', ''];

  const errorMessage =
    error ||
    (value && !isValid
      ? 'Enter a valid 24-hour time.'
      : undefined);

  const errorId = `${id}-error`;

  const controlClass = `w-full min-w-0 border-2
    bg-card px-3 py-2 text-ink
    enabled:hover:bg-surface
    disabled:cursor-not-allowed disabled:opacity-60
    ${errorMessage ? 'border-closed-red' : 'border-pixel'}`;

  function changeHour(nextHour: string) {
    const nextTime = `${nextHour}:${minute || '00'}`;

    if (!disabled && timePattern.test(nextTime)) {
      onChange(nextTime);
    }
  }

  function changeMinute(nextMinute: string) {
    const nextTime = `${hour || '00'}:${nextMinute}`;

    if (!disabled && timePattern.test(nextTime)) {
      onChange(nextTime);
    }
  }

  return (
    <fieldset
      disabled={disabled}
      className="min-w-0 border-0 p-0"
    >
      <legend className="font-pixel mb-3 text-xs text-ink">
        {label}
      </legend>

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2">
        <div className="min-w-0">
          <label
            htmlFor={`${id}-hour`}
            className="mb-1 block text-sm text-muted"
          >
            Hours
          </label>

          <select
            id={`${id}-hour`}
            value={hour}
            onChange={(event) => changeHour(event.target.value)}
            aria-invalid={Boolean(errorMessage)}
            aria-describedby={errorMessage ? errorId : undefined}
            className={controlClass}
          >
            <option value="" disabled>
              HH
            </option>

            {hours.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <span className="pb-2 text-xl font-bold">:</span>

        <div className="min-w-0">
          <label
            htmlFor={`${id}-minute`}
            className="mb-1 block text-sm text-muted"
          >
            Minutes
          </label>

          <select
            id={`${id}-minute`}
            value={minute}
            onChange={(event) => changeMinute(event.target.value)}
            aria-invalid={Boolean(errorMessage)}
            aria-describedby={errorMessage ? errorId : undefined}
            className={controlClass}
          >
            <option value="" disabled>
              MM
            </option>

            {minutes.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="button"
        disabled={disabled || value === ''}
        onClick={() => onChange('')}
        className="mt-3 border-2 border-pixel bg-card px-3 py-1
          text-sm text-ink enabled:hover:bg-surface
          disabled:cursor-not-allowed disabled:opacity-60"
      >
        Clear
      </button>

      {errorMessage && (
        <p id={errorId} className="mt-2 text-sm text-closed-red">
          {errorMessage}
        </p>
      )}
    </fieldset>
  );
}