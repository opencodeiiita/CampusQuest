import { PLACE_CATEGORIES } from '@campusquest/shared';
import { useId, useState, type RefObject } from 'react';
import {
  countActiveFilters,
  isValidTimeString,
  PRICE_FILTER_OPTIONS,
  RATING_FILTER_OPTIONS,
  TIME_PRESET_OPTIONS,
  type CategoryFilter,
  type PlaceFilters,
} from '../hooks/usePlaceFilters';
import { playSfx } from '../lib/audio';
import { TimePicker } from './forms';
import './FilterBar.css';

const CATEGORY_OPTIONS: readonly CategoryFilter[] = ['all', ...PLACE_CATEGORIES];

export interface FilterBarProps {
  filters: PlaceFilters;
  onFilterChange: <K extends keyof PlaceFilters>(key: K, value: PlaceFilters[K]) => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
  searchInputRef?: RefObject<HTMLInputElement | null>;
  className?: string;
}

export default function FilterBar({
  filters,
  onFilterChange,
  onClearFilters,
  hasActiveFilters,
  searchInputRef,
  className,
}: FilterBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const panelId = useId();
  const timePickerId = useId();
  const activeCount = countActiveFilters(filters);

  const customTimeValue = isValidTimeString(filters.time) ? filters.time : '';

  function handleToggleMobile() {
    playSfx('click');
    setMobileOpen((prev) => !prev);
  }

  function handleCategoryClick(category: CategoryFilter) {
    playSfx('click');
    onFilterChange('category', category);
  }

  function handlePriceClick(value: number | null) {
    playSfx('click');
    onFilterChange('maxPrice', value);
  }

  function handleRatingClick(value: number | null) {
    playSfx('click');
    onFilterChange('minRating', value);
  }

  function handleTimePresetClick(value: string) {
    playSfx('click');
    onFilterChange('time', value);
  }

  function handleCustomTimeChange(value: string) {
    playSfx('click');
    onFilterChange('time', value);
  }

  function handleClear() {
    playSfx('click');
    onClearFilters();
  }

  return (
    <div
      role="search"
      aria-label="Filter places"
      className={['filter-bar', className].filter(Boolean).join(' ')}
    >
      <div className="filter-bar-top">
        <label className="filter-search">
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
            aria-label="Search places, tags, description or menu items"
            placeholder="Search places, chai, tags..."
            value={filters.q}
            onChange={(event) => onFilterChange('q', event.target.value)}
            className="filter-search-input"
          />
        </label>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleClear}
            className="filter-clear-btn font-pixel"
          >
            Clear Filters
          </button>
        )}

        <button
          type="button"
          aria-expanded={mobileOpen}
          aria-controls={panelId}
          onClick={handleToggleMobile}
          className="filter-toggle-btn font-pixel"
        >
          <span>Filters</span>
          {activeCount > 0 && (
            <span className="filter-count-badge" aria-label={`${activeCount} active`}>
              {activeCount}
            </span>
          )}
        </button>
      </div>

      <div id={panelId} data-open={mobileOpen ? 'true' : 'false'} className="filter-panel">
        <div className="filter-group">
          <span className="filter-group-label font-pixel">Category</span>
          <div role="group" aria-label="Category" className="filter-chips">
            {CATEGORY_OPTIONS.map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={filters.category === category}
                onClick={() => handleCategoryClick(category)}
                className="filter-chip"
              >
                {category === 'all' ? 'All' : category}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-row-meta">
          <div className="filter-group">
            <span className="filter-group-label font-pixel">Max Price</span>
            <div role="group" aria-label="Max price" className="filter-chips">
              {PRICE_FILTER_OPTIONS.map((option) => (
                <button
                  key={option.label}
                  type="button"
                  aria-pressed={filters.maxPrice === option.value}
                  onClick={() => handlePriceClick(option.value)}
                  className="filter-chip"
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <span className="filter-group-label font-pixel">Min Rating</span>
            <div role="group" aria-label="Minimum rating" className="filter-chips">
              {RATING_FILTER_OPTIONS.map((option) => (
                <button
                  key={option.label}
                  type="button"
                  aria-pressed={filters.minRating === option.value}
                  onClick={() => handleRatingClick(option.value)}
                  className="filter-chip"
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="filter-group">
          <span className="filter-group-label font-pixel">Open At (IST)</span>
          <div className="filter-time-row">
            <div role="group" aria-label="Time presets" className="filter-chips">
              {TIME_PRESET_OPTIONS.map((option) => (
                <button
                  key={option.label}
                  type="button"
                  aria-pressed={filters.time === option.value}
                  onClick={() => handleTimePresetClick(option.value)}
                  className="filter-chip"
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="filter-time-picker">
              <TimePicker
                id={timePickerId}
                label="Custom Time (IST)"
                value={customTimeValue}
                onChange={handleCustomTimeChange}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
