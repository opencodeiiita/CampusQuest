import { useRef, useState, type KeyboardEvent } from 'react';
import { playSfx } from '../lib/audio';

export type StarRatingSize = 'sm' | 'md' | 'lg';

export interface StarRatingProps {
  /** Rating value from 0 to 5 (supports fractional averages such as 4.3 in readOnly mode). */
  value: number;
  /** Called with the selected rating (1-5) when a star is chosen in interactive mode. */
  onChange?: (value: number) => void;
  /** When true, displays a non-interactive rating with fractional star fill. */
  readOnly?: boolean;
  /** Preset star size. */
  size?: StarRatingSize;
  /** Optional custom accessible label for the rating container. */
  ariaLabel?: string;
  /** Show a numeric readout next to the stars (for example "4.3" or "4/5"). */
  showValue?: boolean;
  /** Optional additional classes on the outer container. */
  className?: string;
}

const MAX_STARS = 5;
const STAR_VALUES = [1, 2, 3, 4, 5] as const;

const SIZE_CONFIG: Record<
  StarRatingSize,
  { iconPx: number; iconClass: string; buttonClass: string; gapClass: string; textClass: string }
> = {
  sm: {
    iconPx: 16,
    iconClass: 'size-4',
    buttonClass: 'min-h-10 min-w-10 sm:min-h-8 sm:min-w-8 p-1',
    gapClass: 'gap-0.5',
    textClass: 'text-[10px]',
  },
  md: {
    iconPx: 24,
    iconClass: 'size-6',
    buttonClass: 'min-h-11 min-w-11 p-1.5',
    gapClass: 'gap-1',
    textClass: 'text-xs',
  },
  lg: {
    iconPx: 32,
    iconClass: 'size-8',
    buttonClass: 'min-h-12 min-w-12 p-1.5',
    gapClass: 'gap-1.5',
    textClass: 'text-sm',
  },
};

// Crisp 16x16 stepped 8-bit star paths matching CampusQuest's PixelIcon conventions.
const STAR_OUTLINE_PATH =
  'M7 0h2v1h1v3h5v2h-1v1h-1v1h-1v3h1v2h1v1h-2v-1h-2v-1H7v1H5v1H3v-1h1v-2h1V8H4V7H3V6H2V4h5V1h0z M7 2v2H6v1H3v1h1v1h1v1h1v3H5v1h2v-1h2v1h2v-1h-1V8h1V7h1V6h1V5h-3V4H9V2z';
const STAR_FILL_PATH =
  'M7 1h2v3h4v2h-1v1h-1v1h-1v3h1v2H9v-1H7v1H5v-2h1V8H5V7H4V6H3V4h4z';
const STAR_HIGHLIGHT_PATH = 'M7 2h1v3H5v1H4V5h3z';
const STAR_SHADOW_PATH = 'M10 8h1v3h1v1h-2v-1H8v-1h2z';

function PixelStar({
  fillPercent,
  iconPx,
  iconClass,
  isPreview,
}: {
  fillPercent: number;
  iconPx: number;
  iconClass: string;
  isPreview: boolean;
}) {
  const clampedFill = Math.min(100, Math.max(0, fillPercent));

  return (
    <span
      className={[
        'relative inline-block shrink-0 select-none transition-transform',
        isPreview ? 'motion-safe:scale-110' : '',
        iconClass,
      ].join(' ')}
    >
      {/* Empty recessed star base */}
      <svg
        aria-hidden="true"
        width={iconPx}
        height={iconPx}
        viewBox="0 0 16 16"
        shapeRendering="crispEdges"
        className="block size-full"
      >
        <path
          d={STAR_FILL_PATH}
          fill="color-mix(in srgb, var(--muted) 22%, var(--surface))"
        />
        <path d={STAR_OUTLINE_PATH} fill="var(--pixel)" />
      </svg>

      {/* Filled pixel star clipped cleanly for both whole and fractional (e.g. 4.3) ratings */}
      {clampedFill > 0 && (
        <svg
          aria-hidden="true"
          width={iconPx}
          height={iconPx}
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className="pointer-events-none absolute inset-0 block size-full"
          style={
            clampedFill < 100
              ? { clipPath: `inset(0 ${100 - clampedFill}% 0 0)` }
              : undefined
          }
        >
          <path d={STAR_FILL_PATH} fill="var(--sunlight)" />
          <path d={STAR_HIGHLIGHT_PATH} fill="#fff7d6" />
          <path d={STAR_SHADOW_PATH} fill="color-mix(in srgb, var(--gold-xp) 55%, var(--sunlight))" />
          <path d={STAR_OUTLINE_PATH} fill="var(--pixel)" />
        </svg>
      )}
    </span>
  );
}

function clampRating(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(MAX_STARS, Math.max(0, value));
}

function formatRating(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function StarRating({
  value,
  onChange,
  readOnly = false,
  size = 'md',
  ariaLabel,
  showValue = false,
  className,
}: StarRatingProps) {
  const [hoverValue, setHoverValue] = useState<number | null>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const safeValue = clampRating(value);
  const activeRating = !readOnly && hoverValue !== null ? hoverValue : safeValue;
  const roundedSelected = Math.round(safeValue);
  const styles = SIZE_CONFIG[size];

  const selectRating = (nextRating: number) => {
    if (readOnly) return;
    playSfx('click');
    onChange?.(nextRating);
  };

  const focusStar = (star: number) => {
    buttonRefs.current[star - 1]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, star: number) => {
    if (readOnly) return;

    let nextStar: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      nextStar = roundedSelected === 0 ? 1 : Math.min(MAX_STARS, star + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      nextStar = Math.max(1, (roundedSelected === 0 ? 1 : star) - 1);
    } else if (event.key === 'Home') {
      nextStar = 1;
    } else if (event.key === 'End') {
      nextStar = MAX_STARS;
    } else if (/^[1-5]$/.test(event.key)) {
      nextStar = Number(event.key);
    }

    if (nextStar !== null) {
      event.preventDefault();
      focusStar(nextStar);
      selectRating(nextStar);
    }
  };

  if (readOnly) {
    const label = ariaLabel ?? `Rated ${formatRating(safeValue)} out of ${MAX_STARS} stars`;
    return (
      <div
        role="img"
        aria-label={label}
        className={['inline-flex items-center', styles.gapClass, className]
          .filter(Boolean)
          .join(' ')}
      >
        <div className={['inline-flex items-center', styles.gapClass].join(' ')}>
          {STAR_VALUES.map((star) => {
            const rawFill = Math.min(1, Math.max(0, safeValue - (star - 1))) * 100;
            const fillPercent = Math.round(rawFill * 10) / 10;
            return (
              <PixelStar
                key={star}
                fillPercent={fillPercent}
                iconPx={styles.iconPx}
                iconClass={styles.iconClass}
                isPreview={false}
              />
            );
          })}
        </div>
        {showValue && (
          <span
            aria-hidden="true"
            className={['ml-1.5 font-pixel text-gold-xp', styles.textClass].join(' ')}
          >
            {formatRating(safeValue)}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={['inline-flex flex-wrap items-center gap-1', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        role="radiogroup"
        aria-label={ariaLabel ?? 'Rate out of 5 stars'}
        onMouseLeave={() => setHoverValue(null)}
        className={['inline-flex items-center', styles.gapClass].join(' ')}
      >
        {STAR_VALUES.map((star) => {
          const isChecked = roundedSelected === star;
          const isTabbable = roundedSelected === 0 ? star === 1 : isChecked;
          const isFilled = star <= activeRating;
          const isPreview = hoverValue !== null && star <= hoverValue;

          return (
            <button
              key={star}
              ref={(el) => {
                buttonRefs.current[star - 1] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isChecked}
              aria-label={`Rate ${star} out of ${MAX_STARS} stars`}
              tabIndex={isTabbable ? 0 : -1}
              onClick={() => selectRating(star)}
              onMouseEnter={() => setHoverValue(star)}
              onFocus={() => setHoverValue(null)}
              onKeyDown={(event) => handleKeyDown(event, star)}
              className={[
                'inline-flex cursor-pointer touch-manipulation items-center justify-center border-2 transition-colors',
                'focus-visible:outline-3 focus-visible:outline-offset-2',
                isPreview
                  ? 'border-[var(--gold-xp)] bg-[color-mix(in_srgb,var(--sunlight)_24%,var(--card))]'
                  : 'border-transparent bg-transparent hover:border-[var(--pixel)]',
                styles.buttonClass,
              ].join(' ')}
            >
              <PixelStar
                fillPercent={isFilled ? 100 : 0}
                iconPx={styles.iconPx}
                iconClass={styles.iconClass}
                isPreview={isPreview}
              />
            </button>
          );
        })}
      </div>

      {showValue && (
        <span
          aria-live="polite"
          className={['ml-1.5 font-pixel text-ink', styles.textClass].join(' ')}
        >
          {activeRating > 0 ? `${Math.round(activeRating)}/${MAX_STARS}` : `0/${MAX_STARS}`}
        </span>
      )}
    </div>
  );
}

export default StarRating;
