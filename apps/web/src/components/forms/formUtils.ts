import type { KeyboardEvent } from 'react';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const HALF_HOURS = Array.from(
  { length: 48 },
  (_, slot) => `${String(Math.floor(slot / 2)).padStart(2, '0')}:${slot % 2 ? '30' : '00'}`,
);

export function isTime(text: string): boolean {
  return TIME_PATTERN.test(text);
}

/** Reads what people type ("9", "930", "9:30", "0930") as "HH:MM", or null if it isn't a time. */
export function parseTime(text: string): string | null {
  const match = /^(\d{1,2}):?(\d{2})?$/.exec(text.trim());
  if (!match?.[1]) return null;
  const time = `${match[1].padStart(2, '0')}:${match[2] ?? '00'}`;
  return isTime(time) ? time : null;
}

/** The next or previous half hour. "HH:MM" strings sort in time order, so they compare directly. */
export function stepTime(time: string, direction: 'next' | 'previous'): string {
  return direction === 'next'
    ? (HALF_HOURS.find((slot) => slot > time) ?? '00:00')
    : (HALF_HOURS.filter((slot) => slot < time).at(-1) ?? '23:30');
}

/** Points a control at its error and helper text, keeping any ids the caller passed in. */
export function describedBy(
  id: string,
  { error, helperText }: { error?: string; helperText?: string },
  callerIds?: string,
): string | undefined {
  const ids = [error && `${id}-error`, helperText && `${id}-helper`, callerIds];
  return ids.filter(Boolean).join(' ') || undefined;
}

/** Arrow keys, Home and End move focus between the buttons in a group. */
export function moveFocus(event: KeyboardEvent<HTMLElement>, columns = 1): void {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const buttons = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled)')];
  const index = buttons.indexOf(event.target as HTMLElement);
  const targets: Record<string, number> = {
    ArrowRight: index + 1,
    ArrowLeft: index - 1,
    ArrowDown: index + columns,
    ArrowUp: index - columns,
    Home: 0,
    End: buttons.length - 1,
  };
  const target = targets[event.key];
  if (index === -1 || target === undefined) return;
  event.preventDefault();
  buttons[(target + buttons.length) % buttons.length]?.focus();
}
