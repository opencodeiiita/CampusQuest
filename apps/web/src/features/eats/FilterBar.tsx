import { PLACE_CATEGORIES } from '@campusquest/shared';
import { useId, useRef, useState, type RefObject } from 'react';
import { TimePicker } from '../../components/forms';
import { playSfx } from '../../lib/audio';
import {
  PRESET_3AM,
  PRICE_PRESETS,
  RATING_PRESETS,
  STRICT_TIME_RE,
  formatBudgetLabel,
  formatCollapsedSummary,
  type PlaceCategoryFilter,
  type PlaceFilters,
  type TimeFilterValue,
} from './usePlaceFilters';

export interface FilterBarProps {
  filters: PlaceFilters;
  activeFilterCount: number;
  searchInputRef?: RefObject<HTMLInputElement | null>;
  onQueryChange: (q: string) => void;
  onCategoryChange: (category: PlaceCategoryFilter) => void;
  onMaxPriceChange: (maxPrice: number | null) => void;
  onMinRatingChange: (minRating: number | null) => void;
  onTimeChange: (time: TimeFilterValue) => void;
  onClearFilters: () => void;
  idPrefix?: string;
  className?: string;
}

const CATEGORY_OPTIONS: readonly { label: string; value: PlaceCategoryFilter }[] = [
  { label: 'All', value: 'all' },
  ...PLACE_CATEGORIES.map((category) => ({ label: category, value: category })),
];

function isCustomTimeValue(time: TimeFilterValue): boolean {
  return time !== 'any' && time !== 'now' && time !== PRESET_3AM && STRICT_TIME_RE.test(time);
}

export default function FilterBar({
  filters,
  activeFilterCount,
  searchInputRef,
  onQueryChange,
  onCategoryChange,
  onMaxPriceChange,
  onMinRatingChange,
  onTimeChange,
  onClearFilters,
  idPrefix,
  className,
}: FilterBarProps) {
  const generatedId = useId();
  const prefix = idPrefix ?? generatedId;
  const panelId = `${prefix}-filter-panel`;
  const summaryId = `${prefix}-filter-summary`;
  const customTimeId = `${prefix}-custom-time`;

  const priceResetRef = useRef<HTMLButtonElement>(null);
  const ratingResetRef = useRef<HTMLButtonElement>(null);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [customPickerOpen, setCustomPickerOpen] = useState(() => isCustomTimeValue(filters.time));
  const [prevTime, setPrevTime] = useState<TimeFilterValue>(filters.time);

  // Close the custom picker automatically when time resets or switches to a non-custom preset externally.
  if (filters.time !== prevTime) {
    setPrevTime(filters.time);
    if (!isCustomTimeValue(filters.time)) {
      setCustomPickerOpen(false);
    }
  }

  const customTimeActive = isCustomTimeValue(filters.time);
  const showCustomPicker = customPickerOpen || customTimeActive;

  const hasCustomPrice =
    filters.maxPrice !== null && !PRICE_PRESETS.some((preset) => preset.value === filters.maxPrice);
  const hasCustomRating =
    filters.minRating !== null &&
    !RATING_PRESETS.some((preset) => preset.value === filters.minRating);

  const collapsedSummary = !mobileOpen ? formatCollapsedSummary(filters) : '';

  function handleCategoryClick(value: PlaceCategoryFilter) {
    playSfx('click');
    onCategoryChange(value);
  }

  function handlePriceClick(value: number | null, moveFocusToReset = false) {
    playSfx('click');
    if (moveFocusToReset) {
      priceResetRef.current?.focus();
    }
    onMaxPriceChange(value);
  }

  function handleRatingClick(value: number | null, moveFocusToReset = false) {
    playSfx('click');
    if (moveFocusToReset) {
      ratingResetRef.current?.focus();
    }
    onMinRatingChange(value);
  }

  function handleTimePresetClick(value: 'any' | 'now' | typeof PRESET_3AM) {
    playSfx('click');
    setCustomPickerOpen(false);
    onTimeChange(value);
  }

  function handleCustomToggle() {
    playSfx('click');
    if (showCustomPicker) {
      setCustomPickerOpen(false);
      if (customTimeActive) {
        onTimeChange('any');
      }
    } else {
      setCustomPickerOpen(true);
    }
  }

  function handleCustomTimeChange(nextValue: string) {
    if (nextValue === '') {
      if (filters.time !== 'any') {
        playSfx('click');
        onTimeChange('any');
      }
      return;
    }
    if (STRICT_TIME_RE.test(nextValue) && nextValue !== filters.time) {
      playSfx('click');
      onTimeChange(nextValue);
    }
  }

  function handleClear() {
    playSfx('click');
    setCustomPickerOpen(false);
    onClearFilters();
  }

  function handleMobileToggle() {
    playSfx('click');
    setMobileOpen((open) => !open);
  }

  return (
    <section
      aria-label="Filter places"
      className={['filter-bar border-2 border-pixel bg-card p-3 sm:p-4', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="filter-top-row flex flex-nowrap items-center gap-2 sm:flex-wrap">
        <div role="search" className="min-w-0 flex-1 sm:basis-44">
          <label
            htmlFor={`${prefix}-search`}
            className="eats-search flex min-h-11 w-full items-center gap-2 border-2 border-pixel bg-surface px-2.5 sm:px-3"
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="hidden shrink-0 text-muted min-[380px]:block"
            >
              <circle cx="7" cy="7" r="5.5" />
              <path d="m11 11 6 6" />
            </svg>
            <input
              ref={searchInputRef}
              id={`${prefix}-search`}
              name="q"
              type="search"
              aria-label="Search places by name, tags, or description"
              placeholder="Search spots..."
              value={filters.q}
              onChange={(event) => onQueryChange(event.target.value)}
              className="min-w-0 flex-1 bg-transparent py-2 text-ink placeholder:text-muted focus-visible:outline-none"
            />
          </label>
        </div>

        <button
          type="button"
          aria-expanded={mobileOpen}
          aria-controls={panelId}
          aria-describedby={collapsedSummary ? summaryId : undefined}
          onClick={handleMobileToggle}
          className="filter-pill filter-toggle font-pixel shrink-0 sm:hidden"
        >
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="filter-badge" aria-label={`${activeFilterCount} active`}>
              {activeFilterCount}
            </span>
          )}
        </button>

        {activeFilterCount > 0 && (
          <button
            type="button"
            aria-label="Clear Filters"
            onClick={handleClear}
            className="filter-clear font-pixel shrink-0"
          >
            <span>
              Clear<span className="hidden sm:inline"> Filters</span>
            </span>
          </button>
        )}
      </div>

      {collapsedSummary && (
        <p id={summaryId} className="mt-2 truncate text-xs font-bold text-muted sm:hidden">
          {collapsedSummary}
        </p>
      )}

      <div
        id={panelId}
        className={[
          'filter-panel mt-3 grid gap-3 border-t-2 border-dashed pt-3',
          mobileOpen ? 'grid' : 'hidden sm:grid',
        ].join(' ')}
      >
        <div className="filter-row">
          <span id={`${prefix}-cat-label`} className="filter-group-label font-pixel">
            Category
          </span>
          <div role="group" aria-labelledby={`${prefix}-cat-label`} className="filter-group">
            {CATEGORY_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={filters.category === option.value}
                onClick={() => handleCategoryClick(option.value)}
                className="filter-pill capitalize"
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-meta-rows">
          <div className="filter-row">
            <span id={`${prefix}-price-label`} className="filter-group-label font-pixel">
              Budget
            </span>
            <div role="group" aria-labelledby={`${prefix}-price-label`} className="filter-group">
              {PRICE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  ref={preset.value === null ? priceResetRef : undefined}
                  type="button"
                  aria-pressed={filters.maxPrice === preset.value}
                  onClick={() => handlePriceClick(preset.value)}
                  className="filter-pill"
                >
                  {preset.label}
                </button>
              ))}
              {hasCustomPrice && filters.maxPrice !== null && (
                <button
                  type="button"
                  aria-pressed="true"
                  onClick={() => handlePriceClick(null, true)}
                  className="filter-pill"
                >
                  {formatBudgetLabel(filters.maxPrice)}
                </button>
              )}
            </div>
          </div>

          <div className="filter-row">
            <span id={`${prefix}-rating-label`} className="filter-group-label font-pixel">
              Rating
            </span>
            <div role="group" aria-labelledby={`${prefix}-rating-label`} className="filter-group">
              {RATING_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  ref={preset.value === null ? ratingResetRef : undefined}
                  type="button"
                  aria-pressed={filters.minRating === preset.value}
                  onClick={() => handleRatingClick(preset.value)}
                  className="filter-pill"
                >
                  {preset.label}
                </button>
              ))}
              {hasCustomRating && filters.minRating !== null && (
                <button
                  type="button"
                  aria-pressed="true"
                  onClick={() => handleRatingClick(null, true)}
                  className="filter-pill"
                >
                  {filters.minRating}+
                </button>
              )}
            </div>
          </div>

          <div className="filter-row">
            <span id={`${prefix}-time-label`} className="filter-group-label font-pixel">
              Hours (IST)
            </span>
            <div role="group" aria-labelledby={`${prefix}-time-label`} className="filter-group">
              <button
                type="button"
                aria-pressed={filters.time === 'any' && !showCustomPicker}
                onClick={() => handleTimePresetClick('any')}
                className="filter-pill"
              >
                Any Time
              </button>
              <button
                type="button"
                aria-pressed={filters.time === 'now'}
                onClick={() => handleTimePresetClick('now')}
                className="filter-pill"
              >
                Open Now
              </button>
              <button
                type="button"
                aria-pressed={filters.time === PRESET_3AM}
                onClick={() => handleTimePresetClick(PRESET_3AM)}
                className="filter-pill"
              >
                Open at 3 AM
              </button>
              <button
                type="button"
                aria-pressed={showCustomPicker}
                aria-expanded={showCustomPicker}
                onClick={handleCustomToggle}
                className="filter-pill"
              >
                {customTimeActive ? `Custom (${filters.time})` : 'Custom Time'}
              </button>
            </div>
          </div>
        </div>

        {showCustomPicker && (
          <div className="filter-custom-time pt-1">
            <TimePicker
              id={customTimeId}
              label="Custom time (IST)"
              value={customTimeActive ? filters.time : ''}
              onChange={handleCustomTimeChange}
              helperText="24-hour IST time (e.g. 03:00 or 21:30)"
            />
          </div>
        )}
      </div>
    </section>
  );
}
