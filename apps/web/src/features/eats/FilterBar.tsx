import { PLACE_CATEGORIES } from '@campusquest/shared';
import { useState, type RefObject } from 'react';
import { TimePicker } from '../../components/forms';
import { playSfx } from '../../lib/audio';
import {
  PRICE_OPTIONS,
  RATING_OPTIONS,
  TIME_PRESETS,
  isValidTimeString,
  type CategoryFilter,
  type PlaceFilters,
  type TimeFilter,
} from './usePlaceFilters';

export interface FilterBarProps {
  filters: PlaceFilters;
  isFiltered: boolean;
  activeCount: number;
  onQueryChange: (query: string) => void;
  onCategoryChange: (category: CategoryFilter) => void;
  onMaxPriceChange: (maxPrice: number | null) => void;
  onMinRatingChange: (minRating: number | null) => void;
  onTimeChange: (time: TimeFilter) => void;
  onClear: () => void;
  searchInputRef?: RefObject<HTMLInputElement | null>;
}

const pillBase =
  'eats-filter min-h-9 cursor-pointer border-2 border-pixel bg-card px-2.5 py-1 text-xs font-bold text-ink transition-colors sm:min-h-10 sm:px-3 sm:text-sm';

export default function FilterBar({
  filters,
  isFiltered,
  activeCount,
  onQueryChange,
  onCategoryChange,
  onMaxPriceChange,
  onMinRatingChange,
  onTimeChange,
  onClear,
  searchInputRef,
}: FilterBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const isCustomTime =
    filters.time !== 'any' &&
    filters.time !== 'now' &&
    filters.time !== '03:00' &&
    isValidTimeString(filters.time);

  const [showCustomTime, setShowCustomTime] = useState(isCustomTime);

  function toggleCategory(next: CategoryFilter) {
    playSfx('click');
    onCategoryChange(next);
  }

  function toggleMaxPrice(next: number | null) {
    playSfx('click');
    onMaxPriceChange(next);
  }

  function toggleMinRating(next: number | null) {
    playSfx('click');
    onMinRatingChange(next);
  }

  function selectTimePreset(next: TimeFilter) {
    playSfx('click');
    setShowCustomTime(false);
    onTimeChange(next);
  }

  function handleCustomTimeToggle() {
    playSfx('click');
    if (showCustomTime) {
      setShowCustomTime(false);
      if (isCustomTime) {
        onTimeChange('any');
      }
      return;
    }
    setShowCustomTime(true);
    if (!isValidTimeString(filters.time)) {
      onTimeChange('21:30');
    }
  }

  function handleClearAll() {
    playSfx('click');
    setShowCustomTime(false);
    onClear();
  }

  return (
    <div
      role="search"
      aria-label="Filter places"
      className="mt-4 mb-4 border-2 border-pixel bg-surface p-2.5 sm:p-4"
    >
      {/* Top row: Search + Mobile Filters toggle + Clear button */}
      <div className="flex items-center gap-2">
        <label className="eats-search flex min-h-10 min-w-0 flex-1 items-center gap-2 border-2 border-pixel bg-card px-3">
          <svg
            aria-hidden="true"
            width="16"
            height="16"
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
            aria-label="Search places, tags or menu items"
            placeholder="Search places, chai, Maggi..."
            value={filters.query}
            onChange={(event) => onQueryChange(event.target.value)}
            className="min-w-0 flex-1 py-1.5 text-sm text-ink placeholder:text-muted focus-visible:outline-none"
          />
        </label>

        <button
          type="button"
          aria-expanded={mobileOpen}
          onClick={() => {
            playSfx('click');
            setMobileOpen((open) => !open);
          }}
          className={`${pillBase} font-pixel shrink-0 sm:hidden`}
        >
          Filters{activeCount > 0 ? ` (${activeCount})` : ''}
        </button>

        {isFiltered && (
          <button
            type="button"
            onClick={handleClearAll}
            className="hidden min-h-10 shrink-0 cursor-pointer border-2 border-pixel bg-card px-3 text-xs font-bold text-ink underline underline-offset-4 hover:bg-sunlight sm:inline-flex sm:items-center"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Collapsible filter groups on 390px mobile, always visible on sm+ */}
      <div className={`${mobileOpen ? 'mt-3 flex' : 'hidden'} flex-col gap-3 sm:mt-3 sm:flex`}>
        {/* Category chips */}
        <div role="group" aria-label="Category" className="flex flex-wrap items-center gap-1.5">
          <span className="font-pixel mr-1 text-[10px] text-muted uppercase">Category:</span>
          {(['all', ...PLACE_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={filters.category === cat}
              onClick={() => toggleCategory(cat)}
              className={`${pillBase} capitalize`}
            >
              {cat === 'all' ? 'All' : cat}
            </button>
          ))}
        </div>

        {/* Budget, Rating & Time row */}
        <div className="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap lg:items-center lg:gap-4">
          <div role="group" aria-label="Max price" className="flex flex-wrap items-center gap-1.5">
            <span className="font-pixel mr-1 text-[10px] text-muted uppercase">Budget:</span>
            {PRICE_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                aria-pressed={filters.maxPrice === opt.value}
                onClick={() => toggleMaxPrice(opt.value)}
                className={pillBase}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Minimum rating"
            className="flex flex-wrap items-center gap-1.5"
          >
            <span className="font-pixel mr-1 text-[10px] text-muted uppercase">Rating:</span>
            {RATING_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                aria-pressed={filters.minRating === opt.value}
                onClick={() => toggleMinRating(opt.value)}
                className={pillBase}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div role="group" aria-label="Open time" className="flex flex-wrap items-center gap-1.5">
            <span className="font-pixel mr-1 text-[10px] text-muted uppercase">Time:</span>
            {TIME_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                aria-pressed={!showCustomTime && filters.time === preset.value}
                onClick={() => selectTimePreset(preset.value)}
                className={pillBase}
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={showCustomTime || isCustomTime}
              onClick={handleCustomTimeToggle}
              className={pillBase}
            >
              Custom
            </button>
          </div>
        </div>

        {(showCustomTime || isCustomTime) && (
          <div className="max-w-xs pt-1">
            <TimePicker
              label="Open at (IST)"
              value={isValidTimeString(filters.time) ? filters.time : '21:30'}
              onChange={(nextTime) => {
                if (isValidTimeString(nextTime)) {
                  onTimeChange(nextTime);
                }
              }}
            />
          </div>
        )}

        {isFiltered && (
          <div className="flex justify-end sm:hidden">
            <button
              type="button"
              onClick={handleClearAll}
              className="min-h-9 cursor-pointer border-2 border-pixel bg-card px-3 text-xs font-bold text-ink underline underline-offset-4"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
