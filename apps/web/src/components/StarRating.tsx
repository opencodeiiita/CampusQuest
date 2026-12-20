import { useCallback, useRef, useState } from 'react';

export interface StarRatingProps {
  /** Current rating, 0-5. Fractional values (e.g. 4.3) render partial stars. */
  value: number;
  /** Called with the new rating when the user picks a star (interactive mode). */
  onChange?: (value: number) => void;
  /** Read-only display mode when true (default: interactive if onChange is set). */
  readOnly?: boolean;
  size?: 'sm' | 'md' | 'lg';
  /** Accessible label for the group, e.g. "Rate this place". */
  label?: string;
}

const STAR_PATH =
  'M12 2.6l2.9 6.1 6.7.9-4.9 4.7 1.2 6.6L12 17.5l-5.9 3.4 1.2-6.6-4.9-4.7 6.7-.9z';

const SIZE_CLASSES = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-10 w-10',
} as const;

const STAR_COUNT = 5;

function Star({ fraction, size }: { fraction: number; size: keyof typeof SIZE_CLASSES }) {
  const pct = Math.max(0, Math.min(1, fraction)) * 100;
  return (
    <span className={`relative inline-block ${SIZE_CLASSES[size]}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" className="absolute inset-0 h-full w-full text-muted" shapeRendering="crispEdges">
        <path d={STAR_PATH} fill="currentColor" />
      </svg>
      <span className="absolute inset-0 overflow-hidden" style={{ width: `${pct}%` }}>
        <svg viewBox="0 0 24 24" className="h-full w-full text-gold-xp" shapeRendering="crispEdges">
          <path d={STAR_PATH} fill="currentColor" />
        </svg>
      </span>
    </span>
  );
}

export default function StarRating({
  value,
  onChange,
  readOnly = false,
  size = 'md',
  label = 'Star rating',
}: StarRatingProps) {
  const interactive = !readOnly && typeof onChange === 'function';
  const [hover, setHover] = useState<number | null>(null);
  const groupRef = useRef<HTMLDivElement>(null);

  const shown = Math.max(0, Math.min(STAR_COUNT, hover ?? value));
  const rounded = Math.round(shown * 10) / 10;

  const pick = useCallback(
    (n: number) => {
      if (interactive) onChange?.(n);
    },
    [interactive, onChange],
  );

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!interactive) return;
      const current = Math.round(value);
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        pick(Math.min(STAR_COUNT, current + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        pick(Math.max(0, current - 1));
      } else if (e.key === 'Home') {
        e.preventDefault();
        pick(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        pick(STAR_COUNT);
      }
    },
    [interactive, value, pick],
  );

  const stars = Array.from({ length: STAR_COUNT }, (_, i) => {
    const fraction = Math.max(0, Math.min(1, shown - i));
    if (!interactive) {
      return <Star key={i} fraction={fraction} size={size} />;
    }
    return (
      <button
        key={i}
        type="button"
        role="radio"
        aria-checked={Math.round(value) === i + 1}
        aria-label={`Rate ${i + 1} out of ${STAR_COUNT} stars`}
        className="cursor-pointer p-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
        onClick={() => pick(i + 1)}
        onMouseEnter={() => setHover(i + 1)}
        onMouseLeave={() => setHover(null)}
        onFocus={() => setHover(i + 1)}
        onBlur={() => setHover(null)}
      >
        <Star fraction={fraction} size={size} />
      </button>
    );
  });

  return (
    <div
      ref={groupRef}
      role={interactive ? 'radiogroup' : 'img'}
      aria-label={interactive ? `${label}: ${rounded} out of ${STAR_COUNT} stars` : `${label}: ${rounded} out of ${STAR_COUNT} stars`}
      className="inline-flex items-center gap-0.5"
      onKeyDown={onKeyDown}
    >
      {stars}
    </div>
  );
}
