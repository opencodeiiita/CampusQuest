import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import './forms.css';

export interface TimePickerProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  id?: string;
  name?: string;
  required?: boolean;
  className?: string;
}

const STRICT_TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const QUICK_PRESETS = ['08:00', '12:00', '18:00', '21:30', '23:30'] as const;

function parseTime(value: string): { hours: string; minutes: string } {
  const match = STRICT_TIME_RE.exec(value);
  if (!match) {
    return { hours: '', minutes: '' };
  }
  return { hours: match[1] ?? '', minutes: match[2] ?? '' };
}

function padTwo(num: number): string {
  return String(num).padStart(2, '0');
}

function isValidHour(raw: string): boolean {
  if (!/^\d{2}$/.test(raw)) return false;
  const num = Number(raw);
  return num >= 0 && num <= 23;
}

function isValidMinute(raw: string): boolean {
  if (!/^\d{2}$/.test(raw)) return false;
  const num = Number(raw);
  return num >= 0 && num <= 59;
}

export function TimePicker({
  label,
  value,
  onChange,
  helperText,
  error,
  disabled = false,
  id,
  name,
  required = false,
  className,
}: TimePickerProps) {
  const generatedId = useId();
  const baseId = id ?? generatedId;
  const labelId = `${baseId}-label`;
  const hourId = `${baseId}-hours`;
  const minuteId = `${baseId}-minutes`;
  const helperId = helperText ? `${baseId}-helper` : undefined;
  const errorId = error ? `${baseId}-error` : undefined;
  const describedBy = [errorId, helperId].filter(Boolean).join(' ') || undefined;

  const parsed = parseTime(value);
  const [hourDraft, setHourDraft] = useState(parsed.hours);
  const [minuteDraft, setMinuteDraft] = useState(parsed.minutes);
  const [panelOpen, setPanelOpen] = useState(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const hourRef = useRef<HTMLInputElement>(null);
  const minuteRef = useRef<HTMLInputElement>(null);
  const hourDraftRef = useRef(parsed.hours);
  const minuteDraftRef = useRef(parsed.minutes);

  useEffect(() => {
    const next = parseTime(value);
    hourDraftRef.current = next.hours;
    minuteDraftRef.current = next.minutes;
    setHourDraft(next.hours);
    setMinuteDraft(next.minutes);
  }, [value]);

  useEffect(() => {
    if (disabled && panelOpen) {
      setPanelOpen(false);
    }
  }, [disabled, panelOpen]);

  useEffect(() => {
    if (!panelOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setPanelOpen(false);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [panelOpen]);

  function setHour(next: string) {
    hourDraftRef.current = next;
    setHourDraft(next);
  }

  function setMinute(next: string) {
    minuteDraftRef.current = next;
    setMinuteDraft(next);
  }

  function commitIfComplete(nextHours: string, nextMinutes: string) {
    if (isValidHour(nextHours) && isValidMinute(nextMinutes)) {
      const formatted = `${nextHours}:${nextMinutes}`;
      if (formatted !== value) {
        onChange(formatted);
      }
    }
  }

  function handleHourChange(rawInput: string) {
    if (disabled) return;
    const digits = rawInput.replace(/\D/g, '').slice(0, 2);

    if (digits.length === 0) {
      setHour('');
      if (minuteDraftRef.current === '' && value !== '') {
        onChange('');
      }
      return;
    }

    if (digits.length === 1) {
      setHour(digits);
      return;
    }

    const num = Number(digits);
    if (num > 23) {
      return;
    }

    setHour(digits);
    commitIfComplete(digits, minuteDraftRef.current);
    if (!isValidMinute(minuteDraftRef.current)) {
      minuteRef.current?.focus();
      minuteRef.current?.select();
    }
  }

  function handleMinuteChange(rawInput: string) {
    if (disabled) return;
    const digits = rawInput.replace(/\D/g, '').slice(0, 2);

    if (digits.length === 0) {
      setMinute('');
      if (hourDraftRef.current === '' && value !== '') {
        onChange('');
      }
      return;
    }

    if (digits.length === 1) {
      setMinute(digits);
      return;
    }

    const num = Number(digits);
    if (num > 59) {
      return;
    }

    setMinute(digits);
    commitIfComplete(hourDraftRef.current, digits);
  }

  function handleHourBlur() {
    const current = hourDraftRef.current;
    if (current.length === 1) {
      const padded = `0${current}`;
      setHour(padded);
      commitIfComplete(padded, minuteDraftRef.current);
    }
  }

  function handleMinuteBlur() {
    const current = minuteDraftRef.current;
    if (current.length === 1) {
      const padded = `0${current}`;
      setMinute(padded);
      commitIfComplete(hourDraftRef.current, padded);
    }
  }

  function stepHour(delta: 1 | -1) {
    if (disabled) return;
    const currentHour = isValidHour(hourDraft)
      ? Number(hourDraft)
      : hourDraft.length === 1
        ? Number(hourDraft)
        : delta > 0
          ? -1
          : 0;
    const nextHour = padTwo((currentHour + delta + 24) % 24);
    const nextMinute = isValidMinute(minuteDraft)
      ? minuteDraft
      : minuteDraft.length === 1
        ? `0${minuteDraft}`
        : '00';
    setHour(nextHour);
    setMinute(nextMinute);
    commitIfComplete(nextHour, nextMinute);
  }

  function stepMinute(delta: 1 | -1) {
    if (disabled) return;
    const currentMinute = isValidMinute(minuteDraft)
      ? Number(minuteDraft)
      : minuteDraft.length === 1
        ? Number(minuteDraft)
        : delta > 0
          ? -1
          : 0;
    const nextMinute = padTwo((currentMinute + delta + 60) % 60);
    const nextHour = isValidHour(hourDraft)
      ? hourDraft
      : hourDraft.length === 1
        ? `0${hourDraft}`
        : '00';
    setHour(nextHour);
    setMinute(nextMinute);
    commitIfComplete(nextHour, nextMinute);
  }

  function handleHourKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (disabled) return;
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      stepHour(1);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      stepHour(-1);
    } else if (event.key === 'ArrowRight') {
      const input = event.currentTarget;
      if (input.selectionStart === input.value.length) {
        event.preventDefault();
        minuteRef.current?.focus();
      }
    } else if (event.key === 'Home') {
      event.preventDefault();
      const nextMinute = isValidMinute(minuteDraft) ? minuteDraft : '00';
      setHour('00');
      setMinute(nextMinute);
      commitIfComplete('00', nextMinute);
    } else if (event.key === 'End') {
      event.preventDefault();
      const nextMinute = isValidMinute(minuteDraft) ? minuteDraft : '00';
      setHour('23');
      setMinute(nextMinute);
      commitIfComplete('23', nextMinute);
    }
  }

  function handleMinuteKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (disabled) return;
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      stepMinute(1);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      stepMinute(-1);
    } else if (event.key === 'ArrowLeft') {
      const input = event.currentTarget;
      if (input.selectionStart === 0) {
        event.preventDefault();
        hourRef.current?.focus();
      }
    } else if (event.key === 'Backspace' && minuteDraft === '') {
      event.preventDefault();
      hourRef.current?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      const nextHour = isValidHour(hourDraft) ? hourDraft : '00';
      setHour(nextHour);
      setMinute('00');
      commitIfComplete(nextHour, '00');
    } else if (event.key === 'End') {
      event.preventDefault();
      const nextHour = isValidHour(hourDraft) ? hourDraft : '00';
      setHour(nextHour);
      setMinute('59');
      commitIfComplete(nextHour, '59');
    }
  }

  function handleClear() {
    if (disabled) return;
    setHour('');
    setMinute('');
    if (value !== '') {
      onChange('');
    }
    hourRef.current?.focus();
  }

  function handlePresetSelect(preset: string) {
    if (disabled) return;
    const { hours, minutes } = parseTime(preset);
    setHour(hours);
    setMinute(minutes);
    onChange(preset);
    setPanelOpen(false);
    toggleRef.current?.focus();
  }

  const hasContent = hourDraft.length > 0 || minuteDraft.length > 0 || value.length > 0;
  const hourNow = isValidHour(hourDraft) ? Number(hourDraft) : undefined;
  const minuteNow = isValidMinute(minuteDraft) ? Number(minuteDraft) : undefined;

  return (
    <div className={['cq-field', className].filter(Boolean).join(' ')}>
      <label id={labelId} htmlFor={hourId} className="cq-form-label font-pixel">
        {label}
      </label>

      <div
        ref={wrapRef}
        className="cq-time-wrap"
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !panelOpen) return;
          event.preventDefault();
          event.stopPropagation();
          const focusWasInPopover = Boolean(popoverRef.current?.contains(document.activeElement));
          setPanelOpen(false);
          if (focusWasInPopover) {
            toggleRef.current?.focus();
          }
        }}
      >
        <div
          role="group"
          aria-labelledby={labelId}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          data-error={error ? 'true' : undefined}
          data-disabled={disabled ? 'true' : undefined}
          className="cq-time-box"
        >
          {name && <input type="hidden" name={name} value={STRICT_TIME_RE.test(value) ? value : ''} />}

          <input
            ref={hourRef}
            id={hourId}
            type="text"
            inputMode="numeric"
            role="spinbutton"
            aria-label={`${label} hours`}
            aria-valuemin={0}
            aria-valuemax={23}
            aria-valuenow={hourNow}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            required={required}
            disabled={disabled}
            placeholder="HH"
            maxLength={2}
            value={hourDraft}
            onChange={(event) => handleHourChange(event.target.value)}
            onBlur={handleHourBlur}
            onKeyDown={handleHourKeyDown}
            className="cq-time-segment"
          />

          <span className="cq-time-colon font-pixel" aria-hidden="true">
            :
          </span>

          <input
            ref={minuteRef}
            id={minuteId}
            type="text"
            inputMode="numeric"
            role="spinbutton"
            aria-label={`${label} minutes`}
            aria-valuemin={0}
            aria-valuemax={59}
            aria-valuenow={minuteNow}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            required={required}
            disabled={disabled}
            placeholder="MM"
            maxLength={2}
            value={minuteDraft}
            onChange={(event) => handleMinuteChange(event.target.value)}
            onBlur={handleMinuteBlur}
            onKeyDown={handleMinuteKeyDown}
            className="cq-time-segment"
          />

          <span className="cq-time-badge font-pixel" aria-hidden="true">
            24H
          </span>

          <button
            type="button"
            disabled={disabled || !hasContent}
            aria-label={`Clear ${label}`}
            className="cq-time-action font-pixel"
            onClick={handleClear}
            title="Clear time"
          >
            ×
          </button>

          <button
            ref={toggleRef}
            type="button"
            disabled={disabled}
            aria-expanded={panelOpen && !disabled}
            aria-label={`Toggle quick time controls for ${label}`}
            className="cq-time-action font-pixel"
            onClick={() => setPanelOpen((prev) => !prev)}
            title="Adjust time"
          >
            {panelOpen ? '▲' : '▼'}
          </button>
        </div>

        {panelOpen && !disabled && (
          <div ref={popoverRef} className="cq-time-popover" role="region" aria-label={`${label} quick selector`}>
            <div className="cq-time-steppers">
              <div className="cq-time-stepper-col">
                <button
                  type="button"
                  aria-label={`Increase ${label} hours`}
                  className="cq-time-action font-pixel"
                  onClick={() => stepHour(1)}
                >
                  +H
                </button>
                <span className="cq-time-stepper-val font-pixel">
                  {isValidHour(hourDraft) ? hourDraft : '--'}
                </span>
                <button
                  type="button"
                  aria-label={`Decrease ${label} hours`}
                  className="cq-time-action font-pixel"
                  onClick={() => stepHour(-1)}
                >
                  -H
                </button>
              </div>

              <div className="cq-time-stepper-col">
                <button
                  type="button"
                  aria-label={`Increase ${label} minutes`}
                  className="cq-time-action font-pixel"
                  onClick={() => stepMinute(1)}
                >
                  +M
                </button>
                <span className="cq-time-stepper-val font-pixel">
                  {isValidMinute(minuteDraft) ? minuteDraft : '--'}
                </span>
                <button
                  type="button"
                  aria-label={`Decrease ${label} minutes`}
                  className="cq-time-action font-pixel"
                  onClick={() => stepMinute(-1)}
                >
                  -M
                </button>
              </div>
            </div>

            <div className="cq-time-presets" role="group" aria-label="Quick time presets">
              {QUICK_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={value === preset}
                  className="cq-time-preset"
                  onClick={() => handlePresetSelect(preset)}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        )}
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

export default TimePicker;
