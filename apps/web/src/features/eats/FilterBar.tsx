import { PLACE_CATEGORIES } from '@campusquest/shared';
import { useState, type RefObject } from 'react';
import { TimePicker } from '../../components/forms/TimePicker';
import { playSfx } from '../../lib/audio';
import { formatTime } from '../../lib/mockPlaces';
import {
  emptyFilters,
  hasActiveFilters,
  MAX_PRICE_OPTIONS,
  MIN_RATING_OPTIONS,
  type PlaceFilters,
} from './usePlaceFilters';

interface FilterBarProps {
  filters: PlaceFilters;
  searchInput?: RefObject<HTMLInputElement | null>;
  update: (changes: Partial<PlaceFilters>) => void;
}

const categoryOptions = [
  ['', 'All'],
  ...PLACE_CATEGORIES.map((value) => [value, value[0]!.toUpperCase() + value.slice(1)] as const),
] as const;

const priceOptions = [
  ['', 'All'],
  ...MAX_PRICE_OPTIONS.map((value) => [value, `Under ₹${value}`] as const),
] as const;

const ratingOptions = [
  ['', 'Any'],
  ...MIN_RATING_OPTIONS.map((value) => [value, `${value}+`] as const),
] as const;

const timeOptions = [
  ['', 'Any Time'],
  ['now', 'Open Now'],
  ['03:00', 'Open at 3 AM'],
] as const;

const filterGroups = [
  { key: 'category', label: 'Category', options: categoryOptions },
  { key: 'maxPrice', label: 'Budget', options: priceOptions },
  { key: 'minRating', label: 'Rating', options: ratingOptions },
  { key: 'time', label: 'Hours (IST)', options: timeOptions },
] as const;

export default function FilterBar({ filters, update, searchInput }: FilterBarProps) {
  const [expanded, setExpanded] = useState(false);
  const active = hasActiveFilters(filters);

  const summary = filterGroups
    .map(({ key, options }) => {
      const current = filters[key];
      if (!current) return '';
      return options.find(([value]) => value === current)?.[1] ?? formatTime(current);
    })
    .filter(Boolean)
    .join(' · ');

  function choose(changes: Partial<PlaceFilters>) {
    playSfx('click');
    update(changes);
  }

  return (
    <div
      role="search"
      className="my-4 border-2 border-pixel bg-surface p-3 shadow-[3px_3px_var(--pixel)] sm:p-4"
    >
      <div className="flex flex-wrap items-center gap-2">
        <label className="eats-search flex min-h-11 min-w-0 basis-40 grow items-center gap-2 border-2 border-pixel bg-card px-3">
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
            ref={searchInput}
            type="search"
            aria-label="Search places, tags, menu items or areas"
            placeholder="Search places, tags..."
            value={filters.q}
            onChange={(event) => update({ q: event.target.value })}
            className="min-w-0 flex-1 py-2 placeholder:text-muted focus-visible:outline-none"
          />
        </label>

        <button
          type="button"
          aria-expanded={expanded}
          aria-controls="place-filter-options"
          onClick={() => {
            playSfx('click');
            setExpanded((prev) => !prev);
          }}
          className="min-h-11 shrink-0 cursor-pointer border-2 border-pixel bg-card px-3 font-bold text-ink lg:hidden"
        >
          Filters <span aria-hidden="true">{expanded ? '−' : '+'}</span>
        </button>

        {active && (
          <>
            {summary && (
              <span className="min-w-0 basis-full text-xs font-bold text-muted sm:basis-auto sm:grow lg:hidden">
                {summary}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                choose(emptyFilters);
                searchInput?.current?.focus();
              }}
              className="min-h-10 shrink-0 cursor-pointer text-sm font-bold text-ink underline underline-offset-4 lg:px-3"
            >
              Clear Filters
            </button>
          </>
        )}
      </div>

      <div
        id="place-filter-options"
        className={`mt-3 flex-wrap gap-x-6 gap-y-3 lg:flex ${expanded ? 'flex' : 'hidden'}`}
      >
        {filterGroups.map(({ key, label, options }) => (
          <div
            key={key}
            role="group"
            aria-label={label}
            className="flex flex-wrap items-center gap-2"
          >
            <span className="font-pixel w-full text-[10px] text-muted sm:w-auto">{label}</span>
            {options.map(([value, text]) => (
              <button
                key={value}
                type="button"
                aria-pressed={filters[key] === value}
                onClick={() => choose({ [key]: value })}
                className="eats-filter min-h-10 cursor-pointer border-2 border-pixel bg-card px-3 text-sm font-bold text-ink"
              >
                {text}
              </button>
            ))}
          </div>
        ))}

        <div className="w-full sm:w-auto sm:min-w-64">
          <TimePicker
            label="Custom time (IST)"
            value={filters.time === 'now' ? '' : filters.time}
            onChange={(time) => choose({ time })}
          />
        </div>
      </div>
    </div>
  );
}
