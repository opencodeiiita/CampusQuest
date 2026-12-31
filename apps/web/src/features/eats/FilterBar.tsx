import { PLACE_CATEGORIES } from '@campusquest/shared';
import { useId, useState, type RefObject } from 'react';
import { TimePicker } from '../../components/forms';
import { playSfx } from '../../lib/audio';
import {
  isValidTimeString,
  LATE_NIGHT_TIME,
  MAX_PRICE_OPTIONS,
  MIN_RATING_OPTIONS,
  type CategoryFilter,
  type PlaceFilters,
  type TimeFilter,
} from './usePlaceFilters';

export interface FilterBarProps {
  filters: PlaceFilters;
  activeCount: number;
  onQueryChange: (q: string) => void;
  onCategoryChange: (category: CategoryFilter) => void;
  onMaxPriceChange: (maxPrice: number | null) => void;
  onMinRatingChange: (minRating: number | null) => void;
  onTimeChange: (time: TimeFilter) => void;
  onClear: () => void;
  searchInputRef?: RefObject<HTMLInputElement | null>;
  className?: string;
}

const CATEGORIES: readonly CategoryFilter[] = ['all', ...PLACE_CATEGORIES];

export default function FilterBar({
  filters,
  activeCount,
  onQueryChange,
  onCategoryChange,
  onMaxPriceChange,
  onMinRatingChange,
  onTimeChange,
  onClear,
  searchInputRef,
  className,
}: FilterBarProps) {
  const panelId = useId();
  const isCustomPreset =
    filters.time !== 'any' && filters.time !== 'now' && filters.time !== LATE_NIGHT_TIME;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [customTimeOpen, setCustomTimeOpen] = useState(isCustomPreset);

  const showCustomPicker = customTimeOpen || isCustomPreset;

  function handleCategoryClick(category: CategoryFilter) {
    playSfx('click');
    onCategoryChange(category);
  }

  function handlePriceClick(value: number | null) {
    playSfx('click');
    onMaxPriceChange(value);
  }

  function handleRatingClick(value: number | null) {
    playSfx('click');
    onMinRatingChange(value);
  }

  function handleTimePreset(next: TimeFilter) {
    playSfx('click');
    setCustomTimeOpen(false);
    onTimeChange(next);
  }

  function handleCustomTimeToggle() {
    playSfx('click');
    setCustomTimeOpen((prev) => !prev);
  }

  function handleClearClick() {
    playSfx('click');
    setCustomTimeOpen(false);
    onClear();
  }

  function handleMobileToggle() {
    playSfx('click');
    setMobileOpen((prev) => !prev);
  }

  return (
    <section
      aria-label="Place filters"
      className={['cq-filter-bar', className].filter(Boolean).join(' ')}
    >
      <div className="cq-filter-top" role="search">
        <label className="cq-filter-search flex min-h-11 min-w-0 flex-1 items-center gap-2 border-2 border-pixel bg-surface px-3">
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            className="shrink-0 text-muted"
          >
            <circle cx="7" cy="7" r="5.5" />
            <path d="m11 11 6 6" />
          </svg>
          <input
            ref={searchInputRef}
            type="search"
            aria-label="Search places, menu items, tags or areas"
            placeholder="Search spots, tags, menu..."
            value={filters.q}
            onChange={(event) => onQueryChange(event.target.value)}
            className="min-w-0 flex-1 bg-transparent py-2 text-ink placeholder:text-muted focus-visible:outline-none"
          />
        </label>

        <button
          type="button"
          aria-expanded={mobileOpen}
          aria-controls={panelId}
          onClick={handleMobileToggle}
          className="cq-filter-mobile-toggle font-pixel"
        >
          <span>{mobileOpen ? 'Hide' : 'Filters'}</span>
          {activeCount > 0 && (
            <span className="cq-filter-count" aria-label={`${activeCount} active`}>
              {activeCount}
            </span>
          )}
        </button>

        {activeCount > 0 && (
          <button
            type="button"
            onClick={handleClearClick}
            className="cq-filter-clear font-pixel"
          >
            Clear Filters
          </button>
        )}
      </div>

      <div id={panelId} className="cq-filter-panel" data-expanded={mobileOpen ? 'true' : 'false'}>
        <div className="cq-filter-group">
          <span className="cq-filter-label font-pixel" id={`${panelId}-cat`}>
            Type
          </span>
          <div role="group" aria-labelledby={`${panelId}-cat`} className="cq-filter-chips">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={filters.category === category}
                onClick={() => handleCategoryClick(category)}
                className="cq-filter-pill capitalize"
              >
                {category === 'all' ? 'All' : category}
              </button>
            ))}
          </div>
        </div>

        <div className="cq-filter-row">
          <div className="cq-filter-group">
            <span className="cq-filter-label font-pixel" id={`${panelId}-price`}>
              Budget
            </span>
            <div role="group" aria-labelledby={`${panelId}-price`} className="cq-filter-chips">
              {MAX_PRICE_OPTIONS.map((option) => (
                <button
                  key={option.label}
                  type="button"
                  aria-pressed={filters.maxPrice === option.value}
                  onClick={() => handlePriceClick(option.value)}
                  className="cq-filter-pill"
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="cq-filter-group">
            <span className="cq-filter-label font-pixel" id={`${panelId}-rating`}>
              Rating
            </span>
            <div role="group" aria-labelledby={`${panelId}-rating`} className="cq-filter-chips">
              {MIN_RATING_OPTIONS.map((option) => (
                <button
                  key={option.label}
                  type="button"
                  aria-pressed={filters.minRating === option.value}
                  onClick={() => handleRatingClick(option.value)}
                  className="cq-filter-pill"
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="cq-filter-group">
            <span className="cq-filter-label font-pixel" id={`${panelId}-time`}>
              Hours
            </span>
            <div role="group" aria-labelledby={`${panelId}-time`} className="cq-filter-chips">
              <button
                type="button"
                aria-pressed={filters.time === 'any'}
                onClick={() => handleTimePreset('any')}
                className="cq-filter-pill"
              >
                Any Time
              </button>
              <button
                type="button"
                aria-pressed={filters.time === 'now'}
                onClick={() => handleTimePreset('now')}
                className="cq-filter-pill"
              >
                Open Now
              </button>
              <button
                type="button"
                aria-pressed={filters.time === LATE_NIGHT_TIME}
                onClick={() => handleTimePreset(LATE_NIGHT_TIME)}
                className="cq-filter-pill"
              >
                Open at 3 AM
              </button>
              <button
                type="button"
                aria-pressed={showCustomPicker}
                onClick={handleCustomTimeToggle}
                className="cq-filter-pill"
              >
                Custom Time
              </button>
            </div>
          </div>
        </div>

        {showCustomPicker && (
          <div className="cq-filter-custom-time">
            <TimePicker
              label="Open at (IST)"
              value={isValidTimeString(filters.time) ? filters.time : ''}
              onChange={(nextTime) => {
                playSfx('click');
                onTimeChange(nextTime || 'any');
              }}
              helperText="24-hour IST (UTC+05:30). Clear to return to Any Time."
            />
          </div>
        )}
      </div>
    </section>
  );
}
