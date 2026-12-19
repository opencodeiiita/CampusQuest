import { useId, useState, type KeyboardEvent } from 'react';

export type StarRatingSize = 'sm' | 'md' | 'lg';

export interface StarRatingProps {
  /** Current rating from 0 to 5 (supports decimals like 4.3 in readOnly mode). */
  value: number;
  /** Called with the selected integer rating (1–5) in interactive mode. */
  onChange?: (rating: number) => void;
  /** When true, renders as a non-interactive display supporting fractional stars. */
  readOnly?: boolean;
  /** Visual star size preset. */
  size?: StarRatingSize;
  /** Optional numeric readout next to the stars (e.g., "4.3"). */
  showValue?: boolean;
  /** Optional accessible label for the rating group/display. */
  ariaLabel?: string;
  className?: string;
}

const SIZE_PX: Record<StarRatingSize, number> = {
  sm: 18,
  md: 26,
  lg: 34,
};

const TOTAL_STARS = 5;

function clampRating(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(TOTAL_STARS, value));
}

/**
 * 16x16 8-bit pixel star path with stepped retro edges.
 */
const PIXEL_STAR_PATH =
  'M7 1h2v3h1v2h4v2h-1v1h-2v2h1v4h-2v-1H9v-1H7v1H6v1H4v-4h1V9H3V8H2V6h4V4h1V1z';

function PixelStar({
  fillPercent,
  sizePx,
  clipId,
}: {
  fillPercent: number;
  sizePx: number;
  clipId: string;
}) {
  const clamped = Math.max(0, Math.min(100, fillPercent));

  return (
    <svg
      width={sizePx}
      height={sizePx}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="block shrink-0"
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="0" y="0" width={(16 * clamped) / 100} height="16" />
        </clipPath>
      </defs>

      {/* Empty star base */}
      <path
        d={PIXEL_STAR_PATH}
        fill="color-mix(in srgb, var(--muted) 24%, transparent)"
        stroke="var(--pixel)"
        strokeWidth="1"
      />

      {/* Filled pixel portion */}
      {clamped > 0 && (
        <path
          d={PIXEL_STAR_PATH}
          clipPath={`url(#${clipId})`}
          fill="var(--sunlight, #ffcf4b)"
          stroke="var(--pixel)"
          strokeWidth="1"
        />
      )}
    </svg>
  );
}

export default function StarRating({
  value,
  onChange,
  readOnly = false,
  size = 'md',
  showValue = false,
  ariaLabel,
  className = '',
}: StarRatingProps) {
  const baseId = useId();
  const [hoverValue, setHoverValue] = useState<number | null>(null);

  const normalizedValue = clampRating(value);
  const displayValue = !readOnly && hoverValue !== null ? hoverValue : normalizedValue;
  const sizePx = SIZE_PX[size];

  const selectRating = (rating: number) => {
    if (readOnly) return;
    const clamped = Math.max(1, Math.min(TOTAL_STARS, Math.round(rating)));
    onChange?.(clamped);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (readOnly) return;
    const current = Math.round(normalizedValue);

    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        e.preventDefault();
        selectRating(current < TOTAL_STARS ? current + 1 : TOTAL_STARS);
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        e.preventDefault();
        selectRating(current > 1 ? current - 1 : 1);
        break;
      case 'Home':
        e.preventDefault();
        selectRating(1);
        break;
      case 'End':
        e.preventDefault();
        selectRating(TOTAL_STARS);
        break;
      default:
        if (e.key >= '1' && e.key <= '5') {
          e.preventDefault();
          selectRating(Number(e.key));
        }
    }
  };

  if (readOnly) {
    const label = ariaLabel ?? `Rated ${normalizedValue.toFixed(1)} out of 5 stars`;
    return (
      <div
        role="img"
        aria-label={label}
        className={`inline-flex items-center gap-1.5 ${className}`.trim()}
      >
        <span className="inline-flex items-center gap-1">
          {Array.from({ length: TOTAL_STARS }).map((_, idx) => {
            const starFill = Math.max(0, Math.min(1, normalizedValue - idx)) * 100;
            return (
              <PixelStar
                key={idx}
                fillPercent={starFill}
                sizePx={sizePx}
                clipId={`${baseId}-ro-${idx}`}
              />
            );
          })}
        </span>
        {showValue && (
          <span
            className="font-pixel text-xs text-ink"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {normalizedValue.toFixed(1)}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel ?? 'Star rating'}
      onMouseLeave={() => setHoverValue(null)}
      onKeyDown={handleKeyDown}
      className={`inline-flex items-center gap-1 ${className}`.trim()}
    >
      {Array.from({ length: TOTAL_STARS }).map((_, idx) => {
        const starNumber = idx + 1;
        const isFilled = starNumber <= Math.round(displayValue);
        const isChecked = starNumber === Math.round(normalizedValue);

        return (
          <button
            key={starNumber}
            type="button"
            role="radio"
            aria-checked={isChecked}
            aria-label={`Rate ${starNumber} out of 5 stars`}
            onMouseEnter={() => setHoverValue(starNumber)}
            onClick={() => selectRating(starNumber)}
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md border-2 border-transparent p-1 transition-transform hover:scale-110 focus-visible:border-[var(--focus)] focus-visible:outline-none active:scale-95"
          >
            <PixelStar
              fillPercent={isFilled ? 100 : 0}
              sizePx={sizePx}
              clipId={`${baseId}-int-${starNumber}`}
            />
          </button>
        );
      })}
      {showValue && (
        <span
          className="ml-1 font-pixel text-xs text-ink"
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          {Math.round(displayValue)}/5
        </span>
      )}
    </div>
  );
}
