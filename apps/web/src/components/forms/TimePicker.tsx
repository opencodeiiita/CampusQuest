import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { playSfx } from '../../lib/audio';
import { FieldShell } from './FieldShell';
import { useFieldIds, type FieldBaseProps } from './fieldUtils';

export interface TimePickerProps extends FieldBaseProps {
  /** Canonical 24-hour 'HH:MM' string or '' when empty. */
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  id?: string;
  name?: string;
  className?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

const CANONICAL_TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

function parseCanonicalTime(value: string): { hour: string; minute: string } | null {
  const match = CANONICAL_TIME_RE.exec(value);
  if (!match || match[1] === undefined || match[2] === undefined) return null;
  return { hour: match[1], minute: match[2] };
}

function formatTwoDigits(num: number): string {
  return String(num).padStart(2, '0');
}

export default function TimePicker({
  value,
  onChange,
  label,
  helperText,
  error,
  disabled = false,
  id,
  name,
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
}: TimePickerProps) {
  const { baseId, labelId, helperId, errorId, describedBy } = useFieldIds(
    id,
    Boolean(helperText),
    Boolean(error),
  );

  const parsed = parseCanonicalTime(value);
  const [hourDraft, setHourDraft] = useState(parsed?.hour ?? '');
  const [minuteDraft, setMinuteDraft] = useState(parsed?.minute ?? '');

  const hourRef = useRef<HTMLInputElement>(null);
  const minuteRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const next = parseCanonicalTime(value);
    setHourDraft(next?.hour ?? '');
    setMinuteDraft(next?.minute ?? '');
  }, [value]);

  function emitIfCanonical(nextHour: string, nextMinute: string): boolean {
    if (nextHour.length !== 2 || nextMinute.length !== 2) return false;
    const h = Number(nextHour);
    const m = Number(nextMinute);
    if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
      return false;
    }
    const canonical = `${nextHour}:${nextMinute}`;
    if (canonical !== value) {
      onChange(canonical);
    }
    return true;
  }

  function handleHourChange(raw: string) {
    if (disabled) return;
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    if (digits.length === 2 && Number(digits) > 23) return;

    setHourDraft(digits);
    emitIfCanonical(digits, minuteDraft);
    if (digits.length === 2) {
      minuteRef.current?.focus();
    }
  }

  function handleMinuteChange(raw: string) {
    if (disabled) return;
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    if (digits.length === 2 && Number(digits) > 59) return;

    setMinuteDraft(digits);
    emitIfCanonical(hourDraft, digits);
  }

  function handleHourKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (disabled) return;
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const delta = event.key === 'ArrowUp' ? 1 : -1;
      const base = hourDraft === '' ? (delta === 1 ? -1 : 0) : Number(hourDraft);
      const nextHour = formatTwoDigits((base + delta + 24) % 24);
      const nextMinute = minuteDraft.length === 2 ? minuteDraft : '00';
      setHourDraft(nextHour);
      setMinuteDraft(nextMinute);
      emitIfCanonical(nextHour, nextMinute);
      return;
    }

    if (
      event.key === ':' ||
      (event.key === 'ArrowRight' && (event.currentTarget.selectionStart ?? 0) >= hourDraft.length)
    ) {
      event.preventDefault();
      minuteRef.current?.focus();
    }
  }

  function handleMinuteKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (disabled) return;
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const delta = event.key === 'ArrowUp' ? 1 : -1;
      const base = minuteDraft === '' ? (delta === 1 ? -1 : 0) : Number(minuteDraft);
      const nextMinute = formatTwoDigits((base + delta + 60) % 60);
      const nextHour = hourDraft.length === 2 ? hourDraft : '00';
      setHourDraft(nextHour);
      setMinuteDraft(nextMinute);
      emitIfCanonical(nextHour, nextMinute);
      return;
    }

    if (
      (event.key === 'ArrowLeft' && (event.currentTarget.selectionStart ?? 0) === 0) ||
      (event.key === 'Backspace' && minuteDraft === '')
    ) {
      event.preventDefault();
      hourRef.current?.focus();
    }
  }

  function handleGroupBlur(event: FocusEvent<HTMLDivElement>) {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;

    if (hourDraft === '' && minuteDraft === '') {
      if (value !== '') onChange('');
      return;
    }

    const paddedHour = hourDraft.length === 1 ? formatTwoDigits(Number(hourDraft)) : hourDraft;
    const paddedMinute =
      minuteDraft.length === 1 ? formatTwoDigits(Number(minuteDraft)) : minuteDraft;

    if (emitIfCanonical(paddedHour, paddedMinute)) {
      setHourDraft(paddedHour);
      setMinuteDraft(paddedMinute);
    } else {
      const fallback = parseCanonicalTime(value);
      setHourDraft(fallback?.hour ?? '');
      setMinuteDraft(fallback?.minute ?? '');
    }
  }

  function handleClear() {
    if (disabled) return;
    setHourDraft('');
    setMinuteDraft('');
    if (value !== '') {
      onChange('');
    }
    playSfx('click');
    hourRef.current?.focus();
  }

  const hasContent = value !== '' || hourDraft !== '' || minuteDraft !== '';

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
        id={baseId}
        role="group"
        aria-labelledby={label ? labelId : ariaLabelledBy}
        aria-label={label ? undefined : ariaLabel}
        aria-describedby={describedBy}
        aria-disabled={disabled || undefined}
        data-invalid={error ? 'true' : undefined}
        onBlur={handleGroupBlur}
        className="retro-field-control flex flex-wrap items-center justify-between gap-2"
      >
        <div className="flex items-center gap-1.5">
          <input
            ref={hourRef}
            type="text"
            inputMode="numeric"
            maxLength={2}
            placeholder="HH"
            aria-label="Hours"
            aria-invalid={error ? true : undefined}
            disabled={disabled}
            value={hourDraft}
            onChange={(event) => handleHourChange(event.target.value)}
            onKeyDown={handleHourKeyDown}
            className="min-h-11 w-12 border-2 border-pixel bg-surface px-1.5 py-1 text-center font-body text-base text-ink disabled:cursor-not-allowed"
          />
          <span aria-hidden="true" className="font-pixel text-xs text-muted">
            :
          </span>
          <input
            ref={minuteRef}
            type="text"
            inputMode="numeric"
            maxLength={2}
            placeholder="MM"
            aria-label="Minutes"
            aria-invalid={error ? true : undefined}
            disabled={disabled}
            value={minuteDraft}
            onChange={(event) => handleMinuteChange(event.target.value)}
            onKeyDown={handleMinuteKeyDown}
            className="min-h-11 w-12 border-2 border-pixel bg-surface px-1.5 py-1 text-center font-body text-base text-ink disabled:cursor-not-allowed"
          />
        </div>

        {name && <input type="hidden" name={name} value={value} />}

        <button
          type="button"
          aria-label="Clear time"
          disabled={disabled || !hasContent}
          onClick={handleClear}
          className="min-h-11 cursor-pointer border-2 border-pixel bg-surface px-2.5 font-pixel text-[10px] text-ink disabled:cursor-not-allowed disabled:opacity-50"
        >
          Clear
        </button>
      </div>
    </FieldShell>
  );
}
