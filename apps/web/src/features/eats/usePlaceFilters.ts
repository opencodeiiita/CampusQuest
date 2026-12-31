import { isOpenAt, PLACE_CATEGORIES, type PlaceCategory } from '@campusquest/shared';
import { useCallback, useEffect, useState } from 'react';
import type { Place } from '../../lib/mockPlaces';

export type CategoryFilter = 'all' | PlaceCategory;
export type TimeFilter = 'any' | 'now' | (string & {});

export interface PlaceFilters {
  query: string;
  category: CategoryFilter;
  maxPrice: number | null;
  minRating: number | null;
  time: TimeFilter;
}

export type FilterablePlace = Omit<Place, 'rating'> & {
  rating?: number | null;
  avgRating?: number | null;
  tags?: readonly string[];
};

export const DEFAULT_PLACE_FILTERS: PlaceFilters = {
  query: '',
  category: 'all',
  maxPrice: null,
  minRating: null,
  time: 'any',
};

export const PRICE_OPTIONS = [
  { label: 'All', value: null },
  { label: 'Under ₹50', value: 50 },
  { label: 'Under ₹150', value: 150 },
] as const;

export const RATING_OPTIONS = [
  { label: 'Any', value: null },
  { label: '3+', value: 3 },
  { label: '4+', value: 4 },
] as const;

export const TIME_PRESETS = [
  { label: 'Any Time', value: 'any' },
  { label: 'Open Now', value: 'now' },
  { label: 'Open at 3 AM', value: '03:00' },
] as const;

const TIME_24H_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const CATEGORY_SET: ReadonlySet<string> = new Set(PLACE_CATEGORIES);
const IST_OFFSET_MS = 330 * 60_000;

export function isValidTimeString(value: string): boolean {
  return TIME_24H_RE.test(value);
}

/**
 * Build a Date for `hhmm` on the current IST (+05:30) calendar day.
 * Using explicit +05:30 ensures identical behavior locally and on UTC CI runners.
 */
export function buildIstDateForTime(hhmm: string, referenceDate: Date = new Date()): Date {
  const ist = new Date(referenceDate.getTime() + IST_OFFSET_MS);
  const year = ist.getUTCFullYear();
  const month = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const day = String(ist.getUTCDate()).padStart(2, '0');
  return new Date(`${year}-${month}-${day}T${hhmm}:00+05:30`);
}

export function parseFiltersFromSearch(search: string): PlaceFilters {
  const params = new URLSearchParams(search);

  const rawQuery = params.get('q') ?? '';
  const rawCategory = params.get('category')?.trim().toLowerCase() ?? '';
  const category: CategoryFilter = CATEGORY_SET.has(rawCategory)
    ? (rawCategory as PlaceCategory)
    : 'all';

  const rawMaxPrice = params.get('maxPrice');
  let maxPrice: number | null = null;
  if (rawMaxPrice !== null && rawMaxPrice.trim() !== '') {
    const parsedPrice = Number(rawMaxPrice);
    if (Number.isFinite(parsedPrice) && parsedPrice > 0) {
      maxPrice = parsedPrice;
    }
  }

  const rawMinRating = params.get('minRating');
  let minRating: number | null = null;
  if (rawMinRating !== null && rawMinRating.trim() !== '') {
    const parsedRating = Number(rawMinRating);
    if (Number.isFinite(parsedRating) && parsedRating >= 1 && parsedRating <= 5) {
      minRating = parsedRating;
    }
  }

  const rawTime = params.get('time')?.trim() ?? '';
  let time: TimeFilter = 'any';
  if (rawTime === 'now' || isValidTimeString(rawTime)) {
    time = rawTime;
  }

  return {
    query: rawQuery,
    category,
    maxPrice,
    minRating,
    time,
  };
}

export function serializeFiltersToSearch(filters: PlaceFilters, existingSearch = ''): string {
  const params = new URLSearchParams(existingSearch);
  for (const key of ['q', 'category', 'maxPrice', 'minRating', 'time']) {
    params.delete(key);
  }
  const trimmedQuery = filters.query.trim();

  if (trimmedQuery) {
    params.set('q', trimmedQuery);
  }
  if (filters.category !== 'all') {
    params.set('category', filters.category);
  }
  if (filters.maxPrice !== null && Number.isFinite(filters.maxPrice) && filters.maxPrice > 0) {
    params.set('maxPrice', String(filters.maxPrice));
  }
  if (filters.minRating !== null && Number.isFinite(filters.minRating) && filters.minRating > 0) {
    params.set('minRating', String(filters.minRating));
  }
  if (filters.time === 'now' || isValidTimeString(filters.time)) {
    params.set('time', filters.time);
  }

  const encoded = params.toString();
  return encoded ? `?${encoded}` : '';
}

export function getFilterTargetDate(
  time: TimeFilter,
  referenceDate: Date = new Date(),
): Date | null {
  if (time === 'now') return referenceDate;
  if (isValidTimeString(time)) return buildIstDateForTime(time, referenceDate);
  return null;
}

export function hasActiveFilters(filters: PlaceFilters): boolean {
  return (
    filters.query.trim() !== '' ||
    filters.category !== 'all' ||
    filters.maxPrice !== null ||
    filters.minRating !== null ||
    filters.time !== 'any'
  );
}

export function countActiveFilters(filters: PlaceFilters): number {
  let count = 0;
  if (filters.query.trim() !== '') count += 1;
  if (filters.category !== 'all') count += 1;
  if (filters.maxPrice !== null) count += 1;
  if (filters.minRating !== null) count += 1;
  if (filters.time !== 'any') count += 1;
  return count;
}

function matchesMaxPrice(place: FilterablePlace, maxPrice: number): boolean {
  const itemPrices = place.items
    .map((item) => item.priceInr)
    .filter((price): price is number => typeof price === 'number' && Number.isFinite(price) && price >= 0);

  if (itemPrices.length > 0) {
    return Math.min(...itemPrices) <= maxPrice;
  }

  return typeof place.avgCostForTwo === 'number' && place.avgCostForTwo <= maxPrice;
}

function matchesMinRating(place: FilterablePlace, minRating: number): boolean {
  const rating = place.rating ?? place.avgRating ?? null;
  return typeof rating === 'number' && Number.isFinite(rating) && rating >= minRating;
}

function matchesTime(place: FilterablePlace, time: TimeFilter, referenceDate: Date): boolean {
  if (time === 'any') return true;
  if (time === 'now') {
    return isOpenAt(place.hours, referenceDate);
  }
  if (isValidTimeString(time)) {
    return isOpenAt(place.hours, buildIstDateForTime(time, referenceDate));
  }
  return true;
}

export function filterPlaces<T extends FilterablePlace>(
  places: readonly T[],
  filters: PlaceFilters,
  referenceDate: Date = new Date(),
): T[] {
  const needle = filters.query.trim().toLowerCase();

  return places.filter((place) => {
    if (filters.category !== 'all' && place.category !== filters.category) {
      return false;
    }

    if (filters.maxPrice !== null && !matchesMaxPrice(place, filters.maxPrice)) {
      return false;
    }

    if (filters.minRating !== null && !matchesMinRating(place, filters.minRating)) {
      return false;
    }

    if (!matchesTime(place, filters.time, referenceDate)) {
      return false;
    }

    if (!needle) {
      return true;
    }

    const searchFields = [
      place.name,
      place.description,
      place.zone,
      place.address,
      ...(place.tags ?? []),
      ...place.items.map((item) => item.name),
    ];

    return searchFields.some(
      (field) => typeof field === 'string' && field.toLowerCase().includes(needle),
    );
  });
}

function readFiltersFromWindow(): PlaceFilters {
  if (typeof window === 'undefined') {
    return DEFAULT_PLACE_FILTERS;
  }
  return parseFiltersFromSearch(window.location.search);
}

export function usePlaceFilters() {
  const [filters, setFilters] = useState<PlaceFilters>(readFiltersFromWindow);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handlePopState = () => {
      setFilters(parseFiltersFromSearch(window.location.search));
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const syncUrl = useCallback((next: PlaceFilters) => {
    if (typeof window === 'undefined') return;
    const nextSearch = serializeFiltersToSearch(next, window.location.search);
    if (window.location.search === nextSearch) return;
    const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);
    window.dispatchEvent(new CustomEvent('campusquest:filters-change'));
  }, []);

  const updateFilters = useCallback(
    (updater: PlaceFilters | ((prev: PlaceFilters) => PlaceFilters)) => {
      setFilters((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        syncUrl(next);
        return next;
      });
    },
    [syncUrl],
  );

  const setQuery = useCallback(
    (query: string) => {
      updateFilters((prev) => ({ ...prev, query }));
    },
    [updateFilters],
  );

  const setCategory = useCallback(
    (category: CategoryFilter) => {
      updateFilters((prev) => ({ ...prev, category }));
    },
    [updateFilters],
  );

  const setMaxPrice = useCallback(
    (maxPrice: number | null) => {
      updateFilters((prev) => ({ ...prev, maxPrice }));
    },
    [updateFilters],
  );

  const setMinRating = useCallback(
    (minRating: number | null) => {
      updateFilters((prev) => ({ ...prev, minRating }));
    },
    [updateFilters],
  );

  const setTime = useCallback(
    (time: TimeFilter) => {
      updateFilters((prev) => ({ ...prev, time }));
    },
    [updateFilters],
  );

  const clearFilters = useCallback(() => {
    updateFilters(DEFAULT_PLACE_FILTERS);
  }, [updateFilters]);

  return {
    filters,
    setQuery,
    setCategory,
    setMaxPrice,
    setMinRating,
    setTime,
    clearFilters,
    isFiltered: hasActiveFilters(filters),
    activeCount: countActiveFilters(filters),
  };
}
