import { useId, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { playSfx } from '../../lib/audio';
import {
  buildDescribedBy,
  clampSegment,
  formatTimeValue,
  parseTimeValue,
  stepTimePart,
} from './formHelpers';
import './forms.css';

export interface TimePickerProps {
  label?: string;
  value: string;
  onChange: (next: string) => void;
  minuteStep?: number;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  clearable?: boolean;
  id?: string;
  className?: string;
}

export function TimePicker({
  label,
  value,
  onChange,
  minuteStep = 15,
  helperText,
  error,
  disabled = false,
  required = false,
  clearable = true,
  id,
  className,
}: TimePickerProps) {
  const generatedId = useId();
  const baseId = id ?? generatedId;
  const hourId = `${baseId}-hour`;
  const minuteId = `${baseId}-minute`;
  const helperId = `${baseId}-helper`;
  const errorId = `${baseId}-error`;

  const hourRef = useRef<HTMLInputElement>(null);
  const minuteRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<{ part: 'hour' | 'minute'; text: string } | null>(null);

  const parsed = parseTimeValue(value);
  const hasValue = parsed.hour !== '' && parsed.minute !== '';
  const hasError = Boolean(error);
  const describedBy = buildDescribedBy(helperId, errorId, Boolean(helperText), hasError);

  const hourDisplay = draft?.part === 'hour' ? draft.text : parsed.hour;
  const minuteDisplay = draft?.part === 'minute' ? draft.text : parsed.minute;

  function emitStep(part: 'hour' | 'minute', delta: number) {
    if (disabled) return;
    setDraft(null);
    playSfx('click');
    onChange(stepTimePart(value, part, delta));
  }

  function handleSegmentChange(part: 'hour' | 'minute', event: ChangeEvent<HTMLInputElement>) {
    if (disabled) return;
    const digits = event.target.value.replace(/\D/g, '').slice(0, 2);

    if (digits === '') {
      setDraft({ part, text: '' });
      return;
    }

    if (digits.length === 1) {
      setDraft({ part, text: digits });
      return;
    }

    const max = part === 'hour' ? 23 : 59;
    const padded = clampSegment(digits, max);
    setDraft(null);

    if (part === 'hour') {
      const nextMinute = parsed.minute === '' ? 0 : Number(parsed.minute);
      onChange(formatTimeValue(Number(padded), nextMinute));
      minuteRef.current?.focus();
      minuteRef.current?.select();
    } else {
      const nextHour = parsed.hour === '' ? 0 : Number(parsed.hour);
      onChange(formatTimeValue(nextHour, Number(padded)));
    }
  }

  function handleSegmentBlur(part: 'hour' | 'minute') {
    if (!draft || draft.part !== part) return;
    const current = draft.text;
    setDraft(null);

    if (current === '') {
      const otherEmpty = part === 'hour' ? parsed.minute === '' : parsed.hour === '';
      if (otherEmpty && value !== '') {
        onChange('');
      }
      return;
    }

    const max = part === 'hour' ? 23 : 59;
    const padded = clampSegment(current, max);
    if (part === 'hour') {
      const nextMinute = parsed.minute === '' ? 0 : Number(parsed.minute);
      onChange(formatTimeValue(Number(padded), nextMinute));
    } else {
      const nextHour = parsed.hour === '' ? 0 : Number(parsed.hour);
      onChange(formatTimeValue(nextHour, Number(padded)));
    }
  }

  function handleSegmentKeyDown(part: 'hour' | 'minute', event: KeyboardEvent<HTMLInputElement>) {
    if (disabled) return;

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      emitStep(part, 1);
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      emitStep(part, -1);
      return;
    }

    if (event.key === 'Escape' && clearable && hasValue) {
      event.preventDefault();
      handleClear();
      return;
    }

    if (part === 'hour' && event.key === 'ArrowRight') {
      const input = event.currentTarget;
      if (input.selectionStart === input.value.length) {
        event.preventDefault();
        minuteRef.current?.focus();
        minuteRef.current?.select();
      }
      return;
    }

    if (part === 'minute') {
      const input = event.currentTarget;
      if (
        (event.key === 'ArrowLeft' && input.selectionStart === 0) ||
        (event.key === 'Backspace' && minuteDisplay === '')
      ) {
        event.preventDefault();
        hourRef.current?.focus();
        hourRef.current?.select();
      }
    }
  }

  function handleClear() {
    if (disabled) return;
    setDraft(null);
    playSfx('click');
    onChange('');
    hourRef.current?.focus();
  }

  return (
    <div id={baseId} className={['cq-field', className].filter(Boolean).join(' ')}>
      {label && (
        <label htmlFor={hourId} className="cq-field-label">
          <span>{label}</span>
          {required && (
            <span className="cq-field-required" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <div
        role="group"
        aria-label={label ?? 'Time picker'}
        data-invalid={hasError ? 'true' : undefined}
        data-disabled={disabled ? 'true' : undefined}
        className="cq-time-shell"
      >
        <div className="cq-time-segments">
          <div className="cq-time-unit">
            <input
              ref={hourRef}
              id={hourId}
              type="text"
              inputMode="numeric"
              role="spinbutton"
              aria-label="Hours"
              aria-valuemin={0}
              aria-valuemax={23}
              aria-valuenow={hasValue ? Number(parsed.hour) : undefined}
              aria-invalid={hasError ? true : undefined}
              aria-describedby={describedBy}
              placeholder="HH"
              maxLength={2}
              disabled={disabled}
              value={hourDisplay}
              onChange={(event) => handleSegmentChange('hour', event)}
              onBlur={() => handleSegmentBlur('hour')}
              onKeyDown={(event) => handleSegmentKeyDown('hour', event)}
              className="cq-time-input"
            />
            <div className="cq-time-steppers">
              <button
                type="button"
                aria-label="Increase hours"
                disabled={disabled}
                onClick={() => emitStep('hour', 1)}
                className="cq-time-step"
              >
                ▲
              </button>
              <button
                type="button"
                aria-label="Decrease hours"
                disabled={disabled}
                onClick={() => emitStep('hour', -1)}
                className="cq-time-step"
              >
                ▼
              </button>
            </div>
          </div>

          <span className="cq-time-colon" aria-hidden="true">
            :
          </span>

          <div className="cq-time-unit">
            <input
              ref={minuteRef}
              id={minuteId}
              type="text"
              inputMode="numeric"
              role="spinbutton"
              aria-label="Minutes"
              aria-valuemin={0}
              aria-valuemax={59}
              aria-valuenow={hasValue ? Number(parsed.minute) : undefined}
              aria-invalid={hasError ? true : undefined}
              aria-describedby={describedBy}
              placeholder="MM"
              maxLength={2}
              disabled={disabled}
              value={minuteDisplay}
              onChange={(event) => handleSegmentChange('minute', event)}
              onBlur={() => handleSegmentBlur('minute')}
              onKeyDown={(event) => handleSegmentKeyDown('minute', event)}
              className="cq-time-input"
            />
            <div className="cq-time-steppers">
              <button
                type="button"
                aria-label="Increase minutes"
                disabled={disabled}
                onClick={() => emitStep('minute', minuteStep)}
                className="cq-time-step"
              >
                ▲
              </button>
              <button
                type="button"
                aria-label="Decrease minutes"
                disabled={disabled}
                onClick={() => emitStep('minute', -minuteStep)}
                className="cq-time-step"
              >
                ▼
              </button>
            </div>
          </div>
        </div>

        <div className="cq-time-actions">
          <span className="cq-time-badge" aria-hidden="true">
            24H
          </span>
          {clearable && (
            <button
              type="button"
              aria-label="Clear time"
              disabled={disabled || (!hasValue && draft === null)}
              onClick={handleClear}
              className="cq-time-clear"
            >
              Clear
            </button>
          )}
        </div>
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

export default TimePicker;
