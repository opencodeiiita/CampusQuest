import { isOpenAt, PLACE_CATEGORIES } from '@campusquest/shared';
import { createContext, useEffect, useState } from 'react';
import { mockPlaces, type Place } from '../../lib/mockPlaces';

// Results under an active time filter already passed isOpenAt(), so badges should not fall back to sample hours.
export const FilterTime = createContext('');

export const MAX_PRICE_OPTIONS = ['25', '50', '150'] as const;
export const MIN_RATING_OPTIONS = ['3', '4'] as const;

export const emptyFilters = {
  q: '',
  category: '',
  maxPrice: '',
  minRating: '',
  time: '',
};

export type PlaceFilters = typeof emptyFilters;

const TIME_VALUE_RE = /^(now|([01]\d|2[0-3]):[0-5]\d)$/;

const istDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function hasActiveFilters(filters: PlaceFilters): boolean {
  return Object.values(filters).some((value) => value.trim().length > 0);
}

export function parseFilters(search: string): PlaceFilters {
  const params = new URLSearchParams(search);
  const rawCategory = params.get('category') ?? '';
  const maxPrice = params.get('maxPrice') ?? '';
  const minRating = params.get('minRating') ?? '';
  const time = params.get('time') ?? '';

  return {
    q: params.get('q') ?? '',
    category: PLACE_CATEGORIES.find((cat) => cat === rawCategory) ?? '',
    maxPrice: (MAX_PRICE_OPTIONS as readonly string[]).includes(maxPrice) ? maxPrice : '',
    minRating: (MIN_RATING_OPTIONS as readonly string[]).includes(minRating) ? minRating : '',
    time: TIME_VALUE_RE.test(time) ? time : '',
  };
}

export function serializeFilters(filters: PlaceFilters, search = ''): string {
  const params = new URLSearchParams(search);
  for (const [key, value] of Object.entries(filters)) {
    const normalized = key === 'q' ? value.trim() : value;
    if (normalized) {
      params.set(key, normalized);
    } else {
      params.delete(key);
    }
  }
  return params.toString();
}

/**
 * Resolves a time filter value against the current calendar date in IST (Asia/Kolkata, +05:30)
 * so preset and custom times evaluate identically on local machines and UTC CI runners.
 */
export function toIstTimestamp(time: string, now: Date): Date | string {
  if (!time || time === 'now') {
    return now;
  }
  return `${istDateFormatter.format(now)}T${time}:00+05:30`;
}

export function filterPlaces(
  places: Place[],
  filters: PlaceFilters,
  now: Date = new Date(),
): Place[] {
  const { category, maxPrice, minRating, time } = filters;
  const query = filters.q.trim().toLowerCase();
  const targetTime = toIstTimestamp(time, now);

  return places.filter((place) => {
    if (category && place.category !== category) return false;
    if (minRating && (place.averageRating ?? -1) < Number(minRating)) return false;

    if (maxPrice) {
      const limit = Number(maxPrice);
      const affordable = place.items.length
        ? place.items.some((item) => item.priceInr <= limit)
        : place.avgCostForTwo <= limit;
      if (!affordable) return false;
    }

    if (time && !isOpenAt(place.hours, targetTime)) return false;

    if (!query) return true;

    return [
      place.name,
      place.description,
      place.zone,
      place.address,
      ...(place.tags ?? []),
      ...place.items.map((item) => item.name),
    ].some((field) => field.toLowerCase().includes(query));
  });
}

function readFiltersFromLocation(): PlaceFilters {
  return typeof window === 'undefined' ? emptyFilters : parseFilters(window.location.search);
}

export function usePlaceFilters(sourcePlaces: Place[] = mockPlaces) {
  const [filters, setFilters] = useState<PlaceFilters>(readFiltersFromLocation);
  const [, refresh] = useState(0);

  useEffect(() => {
    const syncFromHistory = () => setFilters(readFiltersFromLocation());
    window.addEventListener('popstate', syncFromHistory);
    return () => window.removeEventListener('popstate', syncFromHistory);
  }, []);

  useEffect(() => {
    if (!filters.time) return;
    const timer = window.setInterval(() => refresh((tick) => tick + 1), 60_000);
    return () => window.clearInterval(timer);
  }, [filters.time]);

  function update(changes: Partial<PlaceFilters>) {
    const next: PlaceFilters = { ...filters, ...changes };
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.search = serializeFilters(next, url.search);
      window.history.replaceState(window.history.state, '', url);
    }
    setFilters(next);
  }

  return {
    filters,
    update,
    results: filterPlaces(sourcePlaces, filters, new Date()),
  };
}
