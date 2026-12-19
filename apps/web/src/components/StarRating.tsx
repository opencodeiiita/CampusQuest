import { useCallback, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';

export interface StarRatingProps {
  /** Current rating, 0–5. Decimals render as partially filled stars. */
  value: number;
  /** Called with the new rating when a star is clicked/keyboard-selected. */
  onChange?: (value: number) => void;
  /** Display-only mode: no hover preview, no buttons. */
  readOnly?: boolean;
  size?: 'sm' | 'md' | 'lg';
  /** Optional accessible group label. */
  ariaLabel?: string;
}

const STAR_COUNT = 5;
const SIZE_PX = { sm: 16, md: 24, lg: 36 } as const;

// 8-bit star path on a 16x16 grid (crispEdges, same idiom as PixelIcon).
const STAR_PATH =
  'M7 0h2v1h1v1h1v2h1v1h1v1h1v1h1v2h-1v1h-1v1h-1v1h-1v2h-1v1h-1v1H9v-1H8v-1H7v-2H6v-1H5V9H4V8H3V7h1V6h1V5h1V3h1V2h1V1h1z';

function clampRating(n: number) {
  return Math.min(STAR_COUNT, Math.max(0, n));
}

function Star({
  index,
  fill,
  size,
  interactive,
  onSelect,
  onHover,
  buttonRef,
}: {
  index: number;
  /** 0 = empty, 1 = full, 0.5 etc. = partial fill. */
  fill: number;
  size: number;
  interactive: boolean;
  onSelect: (n: number) => void;
  onHover: (n: number | null) => void;
  buttonRef?: (el: HTMLButtonElement | null) => void;
}) {
  const pct = Math.round(clampRating(fill) * 100);
  const star = (
    <span style={{ position: 'relative', display: 'inline-block', width: size, height: size }}>
      {/* empty star */}
      <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" style={{ display: 'block', color: '#9ca3af' }}>
        <path d={STAR_PATH} fill="currentColor" fillRule="evenodd" shapeRendering="crispEdges" />
      </svg>
      {/* filled star clipped to `pct` */}
      {pct > 0 && (
        <span style={{ position: 'absolute', inset: 0, width: `${pct}%`, overflow: 'hidden' }}>
          <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" style={{ display: 'block', color: '#ffd23f' }}>
            <path d={STAR_PATH} fill="currentColor" fillRule="evenodd" shapeRendering="crispEdges" />
          </svg>
        </span>
      )}
    </span>
  );

  if (!interactive) {
    return <span aria-hidden="true">{star}</span>;
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={`Rate ${index + 1} out of ${STAR_COUNT} stars`}
      onClick={() => onSelect(index + 1)}
      onMouseEnter={() => onHover(index + 1)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(index + 1)}
      onBlur={() => onHover(null)}
      style={{
        background: 'none',
        border: 'none',
        padding: 0,
        cursor: 'pointer',
        lineHeight: 0,
      }}
    >
      {star}
    </button>
  );
}

export function StarRating({
  value,
  onChange,
  readOnly = false,
  size = 'md',
  ariaLabel = 'Star rating',
}: StarRatingProps) {
  const interactive = !readOnly && typeof onChange === 'function';
  const [hovered, setHovered] = useState<number | null>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const px = SIZE_PX[size];
  const displayValue = clampRating(hovered ?? value);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (!interactive) return;
      const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (delta === 0) return;
      e.preventDefault();
      const next = clampRating(Math.round(displayValue) + delta);
      const bounded = Math.min(STAR_COUNT, Math.max(1, next));
      onChange?.(bounded);
      buttonRefs.current[bounded - 1]?.focus();
    },
    [interactive, displayValue, onChange]
  );

  return (
    <div
      role={interactive ? 'radiogroup' : 'img'}
      aria-label={
        interactive
          ? ariaLabel
          : `${ariaLabel}: rated ${value.toFixed(1)} out of ${STAR_COUNT} stars`
      }
      onKeyDown={handleKeyDown}
      style={{ display: 'inline-flex', gap: 2, alignItems: 'center' }}
    >
      {Array.from({ length: STAR_COUNT }, (_, i) => (
        <Star
          key={i}
          index={i}
          size={px}
          interactive={interactive}
          fill={displayValue - i}
          onSelect={(n) => onChange?.(n)}
          onHover={setHovered}
          buttonRef={(el) => {
            buttonRefs.current[i] = el;
          }}
        />
      ))}
    </div>
  );
}

export default StarRating;
