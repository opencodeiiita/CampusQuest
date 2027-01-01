import { PLACE_CATEGORIES } from '@campusquest/shared';
import { useState, type ReactNode } from 'react';
import PixelIcon from '../../components/PixelIcon';
import { playSfx } from '../../lib/audio';
import { formatTime } from '../../lib/mockPlaces';
import { PRICES, RATINGS, type usePlaceFilters } from './usePlaceFilters';

const pill =
  'eats-filter min-h-10 cursor-pointer border-2 border-pixel bg-card px-2 font-bold sm:px-2.5';
const presets = [
  ['', 'Any Time'],
  ['now', 'Open Now'],
  ['03:00', 'Open at 3 AM'],
] as const;

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1.5">
      <span className="font-pixel mr-1 w-full text-[9px] text-muted sm:w-auto">{label}</span>
      {children}
    </div>
  );
}

export default function FilterBar({
  filters,
  update,
  clear,
  searchInput,
}: ReturnType<typeof usePlaceFilters>) {
  const [expanded, setExpanded] = useState(false);
  const { q, category, maxPrice, minRating, time } = filters;
  const summary = [
    category,
    maxPrice && `≤ ₹${maxPrice}`,
    minRating && `${minRating}+ ★`,
    time && (presets.find(([value]) => value === time)?.[1] ?? formatTime(time)),
  ].filter(Boolean);
  const count = summary.length + (q ? 1 : 0);

  return (
    <div
      role="search"
      className="grid gap-3 text-sm text-ink md:grid-cols-[minmax(0,1fr)_auto_auto]"
    >
      <div className="flex min-w-0 items-center gap-2">
        <label className="eats-search flex min-h-11 min-w-0 flex-1 items-center gap-2 border-2 border-pixel bg-card px-3">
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
            placeholder="Search places or food"
            value={q}
            onChange={(event) => update({ q: event.target.value })}
            className="min-w-0 flex-1 py-2 text-base placeholder:text-muted focus-visible:outline-none"
          />
        </label>
        <button
          type="button"
          className={`${pill} font-pixel min-h-11 text-[10px] md:hidden`}
          aria-expanded={expanded}
          aria-controls="place-options"
          onClick={() => {
            playSfx('click');
            setExpanded(!expanded);
          }}
        >
          {expanded ? 'Hide' : 'Filters'} {expanded ? '−' : '+'}
        </button>
      </div>
      {count > 0 && (
        <div className="flex items-center justify-between gap-2 md:col-start-3 md:row-start-1">
          <span className="font-bold text-gold-xp first-letter:uppercase md:hidden">
            {expanded ? `${count} active` : summary.join(' · ')}
          </span>
          <button
            type="button"
            className="ml-auto min-h-9 shrink-0 cursor-pointer font-bold underline underline-offset-4"
            onClick={clear}
          >
            Clear Filters
          </button>
        </div>
      )}
      <div id="place-options" className={`${expanded ? 'grid gap-3' : 'hidden'} md:contents`}>
        <div
          role="group"
          aria-label="Category"
          className="grid grid-cols-3 items-center gap-1.5 sm:flex sm:flex-wrap md:col-start-2 md:row-start-1"
        >
          {(['', ...PLACE_CATEGORIES] as const).map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={category === value}
              className={`${pill} capitalize`}
              onClick={() => update({ category: value })}
            >
              {value || 'All'}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 sm:gap-x-5 md:col-span-full min-[1160px]:justify-between">
          <Group label="Max price">
            {[null, ...PRICES].map((value) => (
              <button
                type="button"
                key={value ?? 'all'}
                aria-pressed={maxPrice === value}
                className={pill}
                onClick={() => update({ maxPrice: value })}
              >
                {value ? `₹${value}` : 'All'}
              </button>
            ))}
          </Group>
          <Group label="Rating">
            {[null, ...RATINGS].map((value) => (
              <button
                type="button"
                key={value ?? 'any'}
                aria-pressed={minRating === value}
                className={pill}
                onClick={() => update({ minRating: value })}
              >
                {value ? `${value}+` : 'Any'}
              </button>
            ))}
          </Group>
          <Group label="Time (IST)">
            {presets.map(([value, label]) => (
              <button
                type="button"
                key={value}
                aria-pressed={time === value}
                className={`${pill} flex items-center gap-1`}
                onClick={() => update({ time: value })}
              >
                {value === '03:00' && <PixelIcon name="moon" />}
                {label}
              </button>
            ))}
            <input
              type="time"
              aria-label="Custom time (IST)"
              value={time === 'now' ? '' : time}
              onChange={(event) => update({ time: event.target.value })}
              className="eats-search min-h-10 cursor-pointer border-2 border-pixel bg-card px-2 font-bold"
            />
          </Group>
        </div>
      </div>
    </div>
  );
}
