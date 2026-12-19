import { useId, useState, type KeyboardEvent } from 'react';

export type StarRatingSize = 'sm' | 'md' | 'lg';

export interface StarRatingProps {
  /** Current rating value (0 to 5; supports decimals like 4.3 in readOnly mode). */
  value: number;
  /** Called with an integer 1–5 when the user picks a rating in interactive mode. */
  onChange?: (rating: number) => void;
  /** When true, renders as a non-interactive display badge supporting fractional stars. */
  readOnly?: boolean;
  /** Visual size preset for the 8-bit star icons. */
  size?: StarRatingSize;
  /** Optional accessible group label (defaults to "Star rating"). */
  label?: string;
  /** Optional numeric readout next to the stars (e.g., "4.3"). */
  showValue?: boolean;
  /** Optional extra CSS classes on the outer container. */
  className?: string;
}

const STAR_COUNT = 5;

const SIZE_CONFIG: Record<
  StarRatingSize,
  { iconPx: number; buttonClass: string; textClass: string; gapClass: string }
> = {
  sm: {
    iconPx: 18,
    buttonClass: 'min-h-[36px] min-w-[36px] p-1.5',
    textClass: 'text-[0.65rem]',
    gapClass: 'gap-0.5',
  },
  md: {
    iconPx: 24,
    buttonClass: 'min-h-[40px] min-w-[40px] p-1.5',
    textClass: 'text-[0.75rem]',
    gapClass: 'gap-1',
  },
  lg: {
    iconPx: 32,
    buttonClass: 'min-h-[44px] min-w-[44px] p-1.5',
    textClass: 'text-[0.875rem]',
    gapClass: 'gap-1.5',
  },
};

// Crisp 16x16 8-bit pixel star paths (outline + interior fill + specular highlight)
const STAR_OUTLINE_PATH =
  'M7 1h2v2h1v2h4v2h-1v1h-1v1h-1v2h1v3h-2v-1H9v-1H7v1H6v1H4v-3h1V9H4V8H3V7H2V5h4V3h1V1z';
const STAR_INNER_PATH =
  'M7 3h2v2h1v1h3v1h-1v1h-1v1h-1v2h1v2H9v-1H7v1H5v-2h1V9H5V8H4V7H3V6h3V5h1V3z';
const STAR_HIGHLIGHT_PATH = 'M7 4h1v2H7V4z M5 6h2v1H5V6z';

function clampRating(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(STAR_COUNT, raw));
}

function formatRating(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

interface PixelStarSvgProps {
  fillPercent: number;
  sizePx: number;
  clipId: string;
  isPreview?: boolean;
}

function PixelStarSvg({ fillPercent, sizePx, clipId, isPreview = false }: PixelStarSvgProps) {
  const clampedFill = Math.max(0, Math.min(100, Math.round(fillPercent)));
  const clipWidth = (clampedFill / 100) * 16;

  return (
    <svg
      aria-hidden="true"
      width={sizePx}
      height={sizePx}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="block shrink-0"
      data-fill-percent={clampedFill}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="0" y="0" width={clipWidth} height="16" />
        </clipPath>
      </defs>

      {/* Stepped pixel border */}
      <path d={STAR_OUTLINE_PATH} fill="var(--pixel)" />

      {/* Empty star interior */}
      <path d={STAR_INNER_PATH} fill="var(--surface)" />

      {/* Filled portion (supports fractional averages like 4.3) */}
      {clampedFill > 0 && (
        <g clipPath={`url(#${clipId})`}>
          <path
            d={STAR_INNER_PATH}
            fill={isPreview ? 'var(--gold-xp)' : 'var(--sunlight)'}
          />
          <path d={STAR_HIGHLIGHT_PATH} fill="var(--card)" opacity="0.65" />
        </g>
      )}
    </svg>
  );
}

export default function StarRating({
  value,
  onChange,
  readOnly = false,
  size = 'md',
  label = 'Star rating',
  showValue = false,
  className,
}: StarRatingProps) {
  const baseId = useId();
  const [hoverValue, setHoverValue] = useState<number | null>(null);

  const clampedValue = clampRating(value);
  const selectedInt = Math.round(clampedValue);
  const activeDisplayValue = !readOnly && hoverValue !== null ? hoverValue : clampedValue;
  const config = SIZE_CONFIG[size];

  const handleSelect = (nextRating: number) => {
    if (readOnly) return;
    onChange?.(nextRating);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, starIndex: number) => {
    if (readOnly) return;

    let nextRating: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      nextRating = Math.min(STAR_COUNT, starIndex + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      nextRating = Math.max(1, starIndex - 1);
    } else if (event.key === 'Home') {
      nextRating = 1;
    } else if (event.key === 'End') {
      nextRating = STAR_COUNT;
    }

    if (nextRating !== null) {
      event.preventDefault();
      setHoverValue(null);
      onChange?.(nextRating);
      const group = event.currentTarget.parentElement;
      const nextBtn = group?.querySelector<HTMLButtonElement>(
        `button[data-star-value="${nextRating}"]`,
      );
      nextBtn?.focus();
    }
  };

  if (readOnly) {
    const formatted = formatRating(clampedValue);
    return (
      <div
        role="img"
        aria-label={`Rated ${formatted} out of ${STAR_COUNT} stars`}
        data-size={size}
        data-readonly="true"
        className={['inline-flex items-center', config.gapClass, className]
          .filter(Boolean)
          .join(' ')}
      >
        {Array.from({ length: STAR_COUNT }, (_, idx) => {
          const starNum = idx + 1;
          const fillPercent = Math.max(0, Math.min(1, clampedValue - idx)) * 100;
          return (
            <PixelStarSvg
              key={starNum}
              fillPercent={fillPercent}
              sizePx={config.iconPx}
              clipId={`${baseId}-star-${starNum}`}
            />
          );
        })}
        {showValue && (
          <span
            aria-hidden="true"
            className={['ml-1.5 font-[var(--font-pixel)] text-gold-xp', config.textClass].join(' ')}
          >
            {formatted}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={['inline-flex items-center', config.gapClass, className]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        role="radiogroup"
        aria-label={label}
        data-size={size}
        data-readonly="false"
        onMouseLeave={() => setHoverValue(null)}
        className={['inline-flex items-center', config.gapClass].join(' ')}
      >
        {Array.from({ length: STAR_COUNT }, (_, idx) => {
          const starNum = idx + 1;
          const isChecked = selectedInt === starNum;
          const isTabbable = selectedInt > 0 ? isChecked : starNum === 1;
          const fillPercent = starNum <= activeDisplayValue ? 100 : 0;
          const isPreview = hoverValue !== null && starNum <= hoverValue;

          return (
            <button
              key={starNum}
              type="button"
              role="radio"
              aria-checked={isChecked}
              aria-label={`Rate ${starNum} out of ${STAR_COUNT} stars`}
              tabIndex={isTabbable ? 0 : -1}
              data-star-value={starNum}
              onClick={() => handleSelect(starNum)}
              onMouseEnter={() => setHoverValue(starNum)}
              onFocus={() => setHoverValue(null)}
              onKeyDown={(event) => handleKeyDown(event, starNum)}
              className={[
                'inline-flex cursor-pointer touch-manipulation items-center justify-center border-2 border-transparent bg-transparent transition-transform hover:scale-110 active:translate-y-0.5 focus-visible:border-[var(--focus)] focus-visible:outline-3 focus-visible:outline-offset-2',
                config.buttonClass,
              ].join(' ')}
            >
              <PixelStarSvg
                fillPercent={fillPercent}
                sizePx={config.iconPx}
                clipId={`${baseId}-star-${starNum}`}
                isPreview={isPreview}
              />
            </button>
          );
        })}
      </div>

      {showValue && (
        <span
          aria-live="polite"
          className={['ml-1.5 font-[var(--font-pixel)] text-gold-xp', config.textClass].join(' ')}
        >
          {activeDisplayValue > 0 ? `${Math.round(activeDisplayValue)}/${STAR_COUNT}` : `0/${STAR_COUNT}`}
        </span>
      )}
    </div>
  );
}
