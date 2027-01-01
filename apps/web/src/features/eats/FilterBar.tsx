import { PLACE_CATEGORIES } from '@campusquest/shared';
import { useId, useRef, type ReactNode } from 'react';
import { TimePicker } from '../../components/forms';
import PixelIcon from '../../components/PixelIcon';
import { playSfx } from '../../lib/audio';
import {
  countActiveFilters,
  PRESET_3AM,
  type PlaceFilters,
  type usePlaceFilters,
} from './usePlaceFilters';

type FilterBarProps = ReturnType<typeof usePlaceFilters>['controls'] & { className?: string };

function FilterGroup({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <div
      role="group"
      aria-labelledby={id}
      className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-2"
    >
      <span id={id} className="font-pixel text-[0.6rem] leading-snug whitespace-nowrap text-muted">
        {label}
      </span>
      <div className="flex min-w-0 flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

const limits = {
  maxPrice: {
    label: 'Budget',
    reset: 'All',
    options: [0, 25, 50, 150],
    format: (value: number) => (value === 0 ? 'Free' : `Up to ₹${value}`),
  },
  minRating: {
    label: 'Rating',
    reset: 'Any',
    options: [3, 4],
    format: (value: number) => `${value}+`,
  },
};

function LimitGroup({
  name,
  value,
  onChange,
}: {
  name: keyof typeof limits;
  value: number | null;
  onChange: (next: number | null) => void;
}) {
  const resetRef = useRef<HTMLButtonElement>(null);
  const { label, reset, options, format } = limits[name];
  const fromLink = value !== null && !options.includes(value);
  const choices = [null, ...options];
  if (fromLink) choices.push(value);

  return (
    <FilterGroup label={label}>
      {choices.map((option) => (
        <button
          key={option ?? reset}
          ref={option === null ? resetRef : undefined}
          type="button"
          className="cq-chip"
          aria-pressed={option === value}
          onClick={() => {
            // A non-preset choice disappears when deselected.
            if (fromLink && option === value) resetRef.current?.focus();
            onChange(option === value ? null : option);
          }}
        >
          {option === null ? reset : format(option)}
        </button>
      ))}
    </FilterGroup>
  );
}

const categories = ['all', ...PLACE_CATEGORIES] as const;
const hours = [
  ['any', 'Any Time'],
  ['now', 'Open Now'],
  [PRESET_3AM, 'Open at 3 AM'],
] as const;

export default function FilterBar({
  filters,
  update,
  clearFilters,
  searchRef,
  editingTime,
  setEditingTime,
  mobileOpen,
  setMobileOpen,
  className = '',
}: FilterBarProps) {
  const panelId = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const { q, category, maxPrice, minRating, time } = filters;
  const active = countActiveFilters(filters);
  const toggleLabel = mobileOpen ? 'Hide filters' : 'Filters';
  const preset = hours.find(([value]) => value === time);
  const custom = editingTime || !preset;
  const summary = [
    category !== 'all' && category,
    maxPrice !== null && limits.maxPrice.format(maxPrice),
    minRating !== null && `${limits.minRating.format(minRating)} stars`,
    time !== 'any' && (preset?.[1] ?? `${time} IST`),
  ]
    .filter(Boolean)
    .join(' · ');

  function select<K extends keyof PlaceFilters>(key: K, value: PlaceFilters[K]) {
    playSfx('click');
    update(key, value);
  }

  function timePreset(value: string) {
    setEditingTime(false);
    select('time', !custom && value === time ? 'any' : value);
  }

  return (
    <div
      role="search"
      aria-label="Filter places"
      className={`filter-bar border-2 border-pixel bg-card p-3 sm:p-4 ${className}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <label className="eats-search flex min-h-11 min-w-0 flex-1 items-center gap-2 border-2 border-pixel bg-surface px-3">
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
            ref={searchRef}
            type="search"
            aria-label="Search places by name, tags, or description"
            placeholder="Search"
            value={q}
            onChange={(event) => update('q', event.target.value.replaceAll('\uFFFD', ''))}
            className="min-w-0 flex-1 bg-transparent py-2 text-ink placeholder:text-muted focus-visible:outline-none"
          />
        </label>
        <button
          type="button"
          ref={toggle}
          aria-label={active ? `${toggleLabel}, ${active} active` : toggleLabel}
          aria-expanded={mobileOpen}
          aria-controls={panelId}
          aria-describedby={!mobileOpen && summary ? `${panelId}-summary` : undefined}
          onClick={() => {
            playSfx('click');
            setMobileOpen(!mobileOpen);
          }}
          className="cq-chip filter-toggle"
        >
          <span className="font-pixel">{mobileOpen ? 'Hide' : 'Filters'}</span>
          {active > 0 && (
            <span
              className="filter-badge font-pixel inline-grid h-5 min-w-5 place-items-center px-1"
              aria-hidden="true"
            >
              {active}
            </span>
          )}
        </button>
        {active > 0 && (
          <button
            type="button"
            aria-label="Clear Filters"
            onClick={clearFilters}
            className="cq-chip filter-clear"
          >
            <span className="font-pixel">
              Clear<span className="hidden sm:inline"> Filters</span>
            </span>
          </button>
        )}
      </div>
      {!mobileOpen && summary && (
        <p
          id={`${panelId}-summary`}
          className="mt-2 text-xs font-bold text-muted first-letter:uppercase sm:hidden"
        >
          {summary}
        </p>
      )}
      <div
        id={panelId}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && mobileOpen) {
            setMobileOpen(false);
            toggle.current?.focus();
          }
        }}
        className={`filter-panel mt-3 grid-cols-1 gap-3 border-t-2 border-dashed pt-3 ${mobileOpen ? 'grid' : 'hidden sm:grid'}`}
      >
        <div className="flex min-w-0 flex-wrap gap-x-6 gap-y-2.5">
          <FilterGroup label="Category">
            {categories.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={category === value}
                onClick={() => select('category', category === value ? 'all' : value)}
                className="cq-chip capitalize"
              >
                {value === 'all' ? 'All' : value}
              </button>
            ))}
          </FilterGroup>
          <LimitGroup
            name="maxPrice"
            value={maxPrice}
            onChange={(value) => select('maxPrice', value)}
          />
          <LimitGroup
            name="minRating"
            value={minRating}
            onChange={(value) => select('minRating', value)}
          />
          <FilterGroup label="Hours (IST)">
            {hours.map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={!custom && time === value}
                onClick={() => timePreset(value)}
                className="cq-chip"
              >
                {value === PRESET_3AM && <PixelIcon name="moon" />}
                {label}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={custom}
              aria-expanded={custom}
              onClick={() => {
                setEditingTime(!custom);
                select('time', !custom && time === PRESET_3AM ? time : 'any');
              }}
              className="cq-chip"
            >
              Custom Time{custom && time !== 'any' && ` · ${time}`}
            </button>
          </FilterGroup>
        </div>
        {custom && (
          <TimePicker
            className="pt-1"
            label="Custom time (IST)"
            value={time === 'any' ? '' : time}
            onChange={(value) => {
              setEditingTime(true);
              select('time', value || 'any');
            }}
            helperText="Enter a 24-hour time in IST. Use × to clear."
          />
        )}
      </div>
    </div>
  );
}
