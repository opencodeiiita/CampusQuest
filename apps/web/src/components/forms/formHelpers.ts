const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function buildDescribedBy(
  helperId: string,
  errorId: string,
  hasHelper: boolean,
  hasError: boolean,
): string | undefined {
  const ids = [hasHelper ? helperId : null, hasError ? errorId : null].filter(Boolean);
  return ids.length > 0 ? ids.join(' ') : undefined;
}

export function toggleTagSelection(
  current: readonly string[],
  target: string,
  options: { multiple?: boolean; maxSelected?: number } = {},
): { next: string[]; changed: boolean } {
  const { multiple = true, maxSelected } = options;
  const isSelected = current.includes(target);

  if (!multiple) {
    return isSelected ? { next: [], changed: true } : { next: [target], changed: true };
  }

  if (isSelected) {
    return { next: current.filter((item) => item !== target), changed: true };
  }

  if (maxSelected !== undefined && current.length >= maxSelected) {
    return { next: [...current], changed: false };
  }

  return { next: [...current, target], changed: true };
}

export function nextFocusableIndex(
  currentIndex: number,
  key: string,
  disabledFlags: readonly boolean[],
): number | null {
  const count = disabledFlags.length;
  if (count === 0) return null;

  const findEnabled = (start: number, step: 1 | -1): number | null => {
    for (let offset = 0; offset < count; offset += 1) {
      const idx = (start + step * offset + count) % count;
      if (!disabledFlags[idx]) return idx;
    }
    return null;
  };

  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return findEnabled(currentIndex + 1, 1);
    case 'ArrowLeft':
    case 'ArrowUp':
      return findEnabled(currentIndex - 1, -1);
    case 'Home':
      return findEnabled(0, 1);
    case 'End':
      return findEnabled(count - 1, -1);
    default:
      return null;
  }
}

export function parseTimeValue(value: string): { hour: string; minute: string } {
  const match = TIME_PATTERN.exec(value.trim());
  if (!match) {
    return { hour: '', minute: '' };
  }
  return { hour: match[1] ?? '', minute: match[2] ?? '' };
}

export function padTwo(num: number): string {
  return String(num).padStart(2, '0');
}

export function formatTimeValue(hour: number, minute: number): string {
  const clampedHour = Math.max(0, Math.min(23, Math.trunc(hour)));
  const clampedMinute = Math.max(0, Math.min(59, Math.trunc(minute)));
  return `${padTwo(clampedHour)}:${padTwo(clampedMinute)}`;
}

export function stepTimePart(currentValue: string, part: 'hour' | 'minute', delta: number): string {
  const parsed = parseTimeValue(currentValue);
  const baseHour = parsed.hour === '' ? 0 : Number(parsed.hour);
  const baseMinute = parsed.minute === '' ? 0 : Number(parsed.minute);

  if (part === 'hour') {
    const nextHour = parsed.hour === '' && delta < 0 ? 23 : (baseHour + delta + 24) % 24;
    return formatTimeValue(nextHour, baseMinute);
  }

  const nextMinute =
    parsed.minute === '' && delta < 0 ? (60 + delta) % 60 : (baseMinute + delta + 60) % 60;
  return formatTimeValue(baseHour, nextMinute);
}

export function clampSegment(raw: string, max: number): string {
  const digits = raw.replace(/\D/g, '').slice(0, 2);
  if (digits === '') return '';
  const num = Number(digits);
  return padTwo(Math.min(max, num));
}
