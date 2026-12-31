import { PLACE_CATEGORIES } from '@campusquest/shared';
import { useState, type RefObject } from 'react';
import { TimePicker } from '../../components/forms/TimePicker';
import { playSfx } from '../../lib/audio';
import { formatTime } from '../../lib/mockPlaces';
import { emptyFilters, type PlaceFilters } from './usePlaceFilters';

interface FilterBarProps {
  filters: PlaceFilters;
  searchInput?: RefObject<HTMLInputElement | null>;
  update: (changes: Partial<PlaceFilters>) => void;
}

const groups = [
  {
    key: 'category',
    label: 'Category',
    options: [['', 'All'], ...PLACE_CATEGORIES.map((value) => [value, value] as const)],
  },
  {
    key: 'maxPrice',
    label: 'Budget',
    options: [
      ['', 'All'],
      ['25', '≤ ₹25'],
      ['50', '≤ ₹50'],
      ['150', '≤ ₹150'],
    ],
  },
  {
    key: 'minRating',
    label: 'Rating',
    options: [
      ['', 'Any'],
      ['3', '3+'],
      ['4', '4+'],
    ],
  },
  {
    key: 'time',
    label: 'Hours (IST)',
    options: [
      ['', 'Any Time'],
      ['now', 'Open Now'],
      ['03:00', 'Open at 3 AM'],
    ],
  },
] as const;

export default function FilterBar({ filters, update, searchInput }: FilterBarProps) {
  const [expanded, setExpanded] = useState(false);
  const active = Object.values(filters).some(Boolean);
  const summary = groups
    .map(
      ({ key, options }) =>
        filters[key] &&
        (options.find(([value]) => filters[key] === value)?.[1] ?? formatTime(filters.time)),
    )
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
        <input
          ref={searchInput}
          type="search"
          aria-label="Search places, menu items or areas"
          placeholder="Search places"
          value={filters.q}
          onChange={(event) => update({ q: event.target.value })}
          className="eats-search min-h-11 min-w-0 basis-1/2 grow border-2 border-pixel bg-card px-3 placeholder:text-muted"
        />
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls="place-options"
          className="min-h-11 border-2 border-pixel bg-card px-3 font-bold lg:hidden"
          onClick={() => {
            playSfx('click');
            setExpanded(!expanded);
          }}
        >
          Filters <span aria-hidden="true">{expanded ? '−' : '+'}</span>
        </button>
        {active && (
          <>
            <span className="basis-1/2 grow text-sm font-bold lg:hidden">{summary}</span>
            <button
              type="button"
              className="min-h-10 shrink-0 cursor-pointer text-sm font-bold underline underline-offset-4 lg:px-3"
              onClick={() => {
                choose(emptyFilters);
                searchInput?.current?.focus();
              }}
            >
              Clear Filters
            </button>
          </>
        )}
      </div>
      <div
        id="place-options"
        className={`mt-3 flex-wrap gap-x-6 gap-y-3 lg:flex ${expanded ? 'flex' : 'hidden'}`}
      >
        {groups.map(({ key, label, options }) => (
          <div
            key={key}
            role="group"
            aria-label={label}
            className="flex flex-wrap items-center gap-2"
          >
            <span className="font-pixel w-full text-[10px] text-muted sm:w-auto">{label}</span>
            {options.map(([value, text]) => (
              <button
                type="button"
                key={value}
                aria-pressed={filters[key] === value}
                onClick={() => choose({ [key]: value })}
                className="eats-filter min-h-10 cursor-pointer border-2 border-pixel bg-card px-3 text-sm font-bold"
              >
                {key === 'category' ? text[0]?.toUpperCase() + text.slice(1) : text}
              </button>
            ))}
            {key === 'time' && (
              <TimePicker
                label="Custom time (IST)"
                className="sm:basis-72"
                value={filters.time === 'now' ? '' : filters.time}
                onChange={(time) => choose({ time })}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
