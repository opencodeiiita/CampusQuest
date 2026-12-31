import { isOpenAt, PLACE_CATEGORIES, type PlaceCategory } from '@campusquest/shared';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Place } from '../lib/mockPlaces';

export type CategoryFilter = 'all' | PlaceCategory;
export type TimeFilter = '' | 'now' | string;

export interface PlaceFilters {
  q: string;
  category: CategoryFilter;
  maxPrice: number | null;
  minRating: number | null;
  time: TimeFilter;
}

export type FilterablePlace = Place & {
  tags?: readonly string[];
  rating?: number | null;
  avgRating?: number | null;
};

export const DEFAULT_FILTERS: PlaceFilters = {
  q: '',
  category: 'all',
  maxPrice: null,
  minRating: null,
  time: '',
};

export const PRICE_FILTER_OPTIONS = [
  { label: 'All', value: null },
  { label: 'Under ₹50', value: 50 },
  { label: 'Under ₹150', value: 150 },
] as const;

export const RATING_FILTER_OPTIONS = [
  { label: 'Any', value: null },
  { label: '3+', value: 3 },
  { label: '4+', value: 4 },
] as const;

export const TIME_PRESET_OPTIONS = [
  { label: 'Any Time', value: '' },
  { label: 'Open Now', value: 'now' },
  { label: 'Open at 3 AM', value: '03:00' },
] as const;

const IST_OFFSET_MS = 330 * 60 * 1000; // Asia/Kolkata is fixed UTC+05:30 (no DST)
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const POSITIVE_NUMBER_PATTERN = /^\d+(?:\.\d+)?$/;
const VALID_CATEGORIES = new Set<string>(PLACE_CATEGORIES);

export function isValidTimeString(value: string): boolean {
  return TIME_PATTERN.test(value);
}

/**
 * Constructs a Date representing the given 24-hour HH:MM clock time
 * on the current IST (+05:30) calendar day, independent of host timezone.
 */
export function buildIstDateForTime(timeHHMM: string, referenceDate: Date = new Date()): Date {
  if (!isValidTimeString(timeHHMM)) {
    throw new RangeError(`Invalid 24-hour time: ${timeHHMM}`);
  }
  const istNow = new Date(referenceDate.getTime() + IST_OFFSET_MS);
  const year = istNow.getUTCFullYear();
  const month = String(istNow.getUTCMonth() + 1).padStart(2, '0');
  const day = String(istNow.getUTCDate()).padStart(2, '0');
  return new Date(`${year}-${month}-${day}T${timeHHMM}:00+05:30`);
}

/**
 * Safely parses URL query parameters into validated PlaceFilters.
 * Malformed or out-of-range values are ignored and fall back to defaults.
 */
export function parseFilterParams(search: string): PlaceFilters {
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(search);
  } catch {
    return { ...DEFAULT_FILTERS };
  }

  const rawQ = params.get('q');
  const q = typeof rawQ === 'string' ? rawQ : '';

  const rawCategory = params.get('category')?.trim().toLowerCase() ?? '';
  const category: CategoryFilter = VALID_CATEGORIES.has(rawCategory)
    ? (rawCategory as PlaceCategory)
    : 'all';

  let maxPrice: number | null = null;
  const rawMaxPrice = params.get('maxPrice')?.trim() ?? '';
  if (POSITIVE_NUMBER_PATTERN.test(rawMaxPrice)) {
    const parsed = Number(rawMaxPrice);
    if (Number.isFinite(parsed) && parsed > 0) {
      maxPrice = parsed;
    }
  }

  let minRating: number | null = null;
  const rawMinRating = params.get('minRating')?.trim() ?? '';
  if (POSITIVE_NUMBER_PATTERN.test(rawMinRating)) {
    const parsed = Number(rawMinRating);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 5) {
      minRating = parsed;
    }
  }

  let time: TimeFilter = '';
  const rawTime = params.get('time')?.trim() ?? '';
  if (rawTime.toLowerCase() === 'now') {
    time = 'now';
  } else if (isValidTimeString(rawTime)) {
    time = rawTime;
  }

  return { q, category, maxPrice, minRating, time };
}

/**
 * Serializes active (non-default) PlaceFilters to a URL query string without leading '?'.
 */
export function serializeFilterParams(filters: PlaceFilters): string {
  const params = new URLSearchParams();
  const trimmedQ = filters.q.trim();

  if (trimmedQ) {
    params.set('q', trimmedQ);
  }
  if (filters.category !== 'all' && VALID_CATEGORIES.has(filters.category)) {
    params.set('category', filters.category);
  }
  if (filters.maxPrice !== null && Number.isFinite(filters.maxPrice) && filters.maxPrice > 0) {
    params.set('maxPrice', String(filters.maxPrice));
  }
  if (
    filters.minRating !== null &&
    Number.isFinite(filters.minRating) &&
    filters.minRating >= 1 &&
    filters.minRating <= 5
  ) {
    params.set('minRating', String(filters.minRating));
  }
  if (filters.time === 'now' || isValidTimeString(filters.time)) {
    params.set('time', filters.time);
  }

  return params.toString();
}

export function countActiveFilters(filters: PlaceFilters): number {
  let count = 0;
  if (filters.q.trim()) count += 1;
  if (filters.category !== 'all') count += 1;
  if (filters.maxPrice !== null) count += 1;
  if (filters.minRating !== null) count += 1;
  if (filters.time !== '') count += 1;
  return count;
}

function getPlaceMinPrice(place: FilterablePlace): number | null {
  const validPrices = (Array.isArray(place.items) ? place.items : [])
    .map((item) => item?.priceInr)
    .filter(
      (price): price is number => typeof price === 'number' && Number.isFinite(price) && price >= 0,
    );

  if (validPrices.length > 0) {
    return Math.min(...validPrices);
  }

  if (
    typeof place.avgCostForTwo === 'number' &&
    Number.isFinite(place.avgCostForTwo) &&
    place.avgCostForTwo >= 0
  ) {
    return place.avgCostForTwo;
  }

  return null;
}

function getPlaceRating(place: FilterablePlace): number | null {
  const candidate = place.rating ?? place.avgRating;
  if (typeof candidate === 'number' && Number.isFinite(candidate)) {
    return candidate;
  }
  return null;
}

function matchesSearch(place: FilterablePlace, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;

  const fields: string[] = [
    place.name,
    place.description ?? '',
    place.zone,
    place.address ?? '',
    ...(Array.isArray(place.tags) ? place.tags : []),
    ...(Array.isArray(place.items) ? place.items.map((item) => item.name) : []),
  ];

  return fields.some((field) => field.toLowerCase().includes(needle));
}

/**
 * Pure filtering function for places using @campusquest/shared's isOpenAt()
 * and explicit IST (+05:30) timestamps.
 */
export function filterPlaces<T extends FilterablePlace>(
  places: readonly T[],
  filters: PlaceFilters,
  referenceDate: Date = new Date(),
): T[] {
  let targetDate: Date | null = null;
  if (filters.time === 'now') {
    targetDate = referenceDate;
  } else if (isValidTimeString(filters.time)) {
    targetDate = buildIstDateForTime(filters.time, referenceDate);
  }

  return places.filter((place) => {
    if (filters.category !== 'all' && place.category !== filters.category) {
      return false;
    }

    if (!matchesSearch(place, filters.q)) {
      return false;
    }

    if (filters.maxPrice !== null) {
      const minPrice = getPlaceMinPrice(place);
      if (minPrice === null || minPrice > filters.maxPrice) {
        return false;
      }
    }

    if (filters.minRating !== null) {
      const rating = getPlaceRating(place);
      if (rating === null || rating < filters.minRating) {
        return false;
      }
    }

    if (targetDate !== null) {
      if (!isOpenAt(place.hours, targetDate)) {
        return false;
      }
    }

    return true;
  });
}

function readWindowFilters(): PlaceFilters {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_FILTERS };
  }
  return parseFilterParams(window.location.search);
}

export interface UsePlaceFiltersOptions {
  referenceDate?: Date;
}

export interface UsePlaceFiltersResult<T extends FilterablePlace> {
  filters: PlaceFilters;
  filteredPlaces: T[];
  activeFilterCount: number;
  hasActiveFilters: boolean;
  setFilter: <K extends keyof PlaceFilters>(key: K, value: PlaceFilters[K]) => void;
  clearFilters: () => void;
}

export function usePlaceFilters<T extends FilterablePlace>(
  places: readonly T[],
  options: UsePlaceFiltersOptions = {},
): UsePlaceFiltersResult<T> {
  const { referenceDate } = options;
  const [filters, setFilters] = useState<PlaceFilters>(readWindowFilters);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const query = serializeFilterParams(filters);
    const nextUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [filters]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handlePopState = () => {
      setFilters(parseFilterParams(window.location.search));
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const setFilter = useCallback(
    <K extends keyof PlaceFilters>(key: K, value: PlaceFilters[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const clearFilters = useCallback(() => {
    setFilters({ ...DEFAULT_FILTERS });
  }, []);

  const filteredPlaces = useMemo(
    () => filterPlaces(places, filters, referenceDate),
    [places, filters, referenceDate],
  );

  const activeFilterCount = useMemo(() => countActiveFilters(filters), [filters]);

  return {
    filters,
    filteredPlaces,
    activeFilterCount,
    hasActiveFilters: activeFilterCount > 0,
    setFilter,
    clearFilters,
  };
}
