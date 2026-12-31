import {
  isOpenAt,
  PLACE_CATEGORIES,
  type PlaceCategory,
  type PlaceHourInput,
  type PlaceItemInput,
} from '@campusquest/shared';
import { useCallback, useEffect, useState } from 'react';
import { formatTime } from '../../lib/mockPlaces';

export type CategoryFilter = 'all' | PlaceCategory;
export type TimeFilter = 'any' | 'now' | string;

export interface PlaceFilters {
  q: string;
  category: CategoryFilter;
  maxPrice: number | null;
  minRating: number | null;
  time: TimeFilter;
}

export interface FilterablePlace {
  name: string;
  description?: string | null;
  category: PlaceCategory;
  zone?: string | null;
  address?: string | null;
  avgCostForTwo?: number | null;
  hours?: readonly PlaceHourInput[] | null;
  items?: readonly Pick<PlaceItemInput, 'name' | 'priceInr' | 'category' | 'isAvailable'>[] | null;
  tags?: readonly string[] | null;
  averageRating?: number | null;
  rating?: number | null;
}

export const DEFAULT_PLACE_FILTERS: PlaceFilters = {
  q: '',
  category: 'all',
  maxPrice: null,
  minRating: null,
  time: 'any',
};

export const LATE_NIGHT_TIME = '03:00';

export const MAX_PRICE_OPTIONS = [
  { label: 'All', value: null },
  { label: 'Free', value: 0 },
  { label: 'Under ₹50', value: 50 },
  { label: 'Under ₹150', value: 150 },
] as const;

export const MIN_RATING_OPTIONS = [
  { label: 'Any', value: null },
  { label: '3+', value: 3 },
  { label: '4+', value: 4 },
] as const;

const IST_OFFSET_MS = 330 * 60 * 1000;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const FILTER_PARAM_KEYS = ['q', 'category', 'maxPrice', 'minRating', 'time'] as const;
const FILTER_SYNC_EVENT = 'campusquest:place-filters-sync';
const CATEGORY_SET: ReadonlySet<string> = new Set(PLACE_CATEGORIES);

export function isValidTimeString(value: string): boolean {
  return TIME_RE.test(value);
}

export function isPlaceCategory(value: string): value is PlaceCategory {
  return CATEGORY_SET.has(value);
}

/**
 * Constructs a Date for the current IST (Asia/Kolkata, UTC+05:30) calendar day
 * at the given 24-hour `HH:MM` time, independent of the host's local timezone.
 */
export function buildIstTimestamp(time: string, referenceNow: Date = new Date()): Date {
  if (!TIME_RE.test(time)) {
    throw new RangeError(`Invalid 24-hour time: ${time}`);
  }
  const safeNow = Number.isFinite(referenceNow.getTime()) ? referenceNow : new Date();
  const istNow = new Date(safeNow.getTime() + IST_OFFSET_MS);
  const year = istNow.getUTCFullYear();
  const month = String(istNow.getUTCMonth() + 1).padStart(2, '0');
  const day = String(istNow.getUTCDate()).padStart(2, '0');
  return new Date(`${year}-${month}-${day}T${time}:00+05:30`);
}

export function resolveFilterTimestamp(
  time: TimeFilter,
  referenceNow: Date = new Date(),
): Date | null {
  if (time === 'now') {
    return Number.isFinite(referenceNow.getTime()) ? referenceNow : new Date();
  }
  if (isValidTimeString(time)) {
    return buildIstTimestamp(time, referenceNow);
  }
  return null;
}

export function getPlaceMinPrice(place: Pick<FilterablePlace, 'items' | 'avgCostForTwo'>): number | null {
  const validItemPrices = (Array.isArray(place.items) ? place.items : [])
    .filter((item) => item && item.isAvailable !== false)
    .map((item) => item.priceInr)
    .filter(
      (price): price is number =>
        typeof price === 'number' && Number.isFinite(price) && price >= 0,
    );

  if (validItemPrices.length > 0) {
    return Math.min(...validItemPrices);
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

export function getPlaceRating(place: Pick<FilterablePlace, 'averageRating' | 'rating'>): number | null {
  const candidate = place.averageRating ?? place.rating;
  if (typeof candidate !== 'number' || !Number.isFinite(candidate) || candidate < 0) {
    return null;
  }
  return candidate;
}

export function matchesPlaceFilters(
  place: FilterablePlace,
  filters: PlaceFilters,
  referenceNow: Date = new Date(),
): boolean {
  if (filters.category !== 'all' && place.category !== filters.category) {
    return false;
  }

  const query = filters.q.trim().toLowerCase();
  if (query) {
    const itemFields = (Array.isArray(place.items) ? place.items : []).flatMap((item) => [
      item?.name,
      item?.category,
    ]);
    const tagFields = Array.isArray(place.tags) ? place.tags : [];
    const searchable = [
      place.name,
      place.description,
      place.zone,
      place.address,
      ...tagFields,
      ...itemFields,
    ];
    const matched = searchable.some(
      (field) => typeof field === 'string' && field.toLowerCase().includes(query),
    );
    if (!matched) {
      return false;
    }
  }

  if (filters.maxPrice !== null && Number.isFinite(filters.maxPrice) && filters.maxPrice >= 0) {
    const minPrice = getPlaceMinPrice(place);
    if (minPrice === null || minPrice > filters.maxPrice) {
      return false;
    }
  }

  if (filters.minRating !== null && Number.isFinite(filters.minRating) && filters.minRating > 0) {
    const rating = getPlaceRating(place);
    if (rating === null || rating < filters.minRating) {
      return false;
    }
  }

  const targetDate = resolveFilterTimestamp(filters.time, referenceNow);
  if (targetDate && !isOpenAt(place.hours, targetDate)) {
    return false;
  }

  return true;
}

export function filterPlaces<T extends FilterablePlace>(
  places: readonly T[],
  filters: PlaceFilters,
  referenceNow: Date = new Date(),
): T[] {
  return places.filter((place) => matchesPlaceFilters(place, filters, referenceNow));
}

export function parseFiltersFromSearch(search: string): PlaceFilters {
  if (!search) {
    return { ...DEFAULT_PLACE_FILTERS };
  }

  let params: URLSearchParams;
  try {
    params = new URLSearchParams(search);
  } catch {
    return { ...DEFAULT_PLACE_FILTERS };
  }

  const rawQ = params.get('q') ?? '';
  const q = rawQ.trim() === '' ? '' : rawQ;

  const rawCategory = (params.get('category') ?? '').trim().toLowerCase();
  const category: CategoryFilter = isPlaceCategory(rawCategory) ? rawCategory : 'all';

  const rawMaxPrice = (params.get('maxPrice') ?? '').trim();
  let maxPrice: number | null = null;
  if (rawMaxPrice !== '') {
    const parsedPrice = Number(rawMaxPrice);
    if (Number.isFinite(parsedPrice) && parsedPrice >= 0) {
      maxPrice = parsedPrice;
    }
  }

  const rawMinRating = (params.get('minRating') ?? '').trim();
  let minRating: number | null = null;
  if (rawMinRating !== '') {
    const parsedRating = Number(rawMinRating);
    if (Number.isFinite(parsedRating) && parsedRating >= 1 && parsedRating <= 5) {
      minRating = parsedRating;
    }
  }

  const rawTime = (params.get('time') ?? '').trim();
  const lowerTime = rawTime.toLowerCase();
  let time: TimeFilter = 'any';
  if (lowerTime === 'now') {
    time = 'now';
  } else if (isValidTimeString(rawTime)) {
    time = rawTime;
  }

  return { q, category, maxPrice, minRating, time };
}

export function serializeFiltersToSearch(filters: PlaceFilters): string {
  const params = new URLSearchParams();
  const q = filters.q.trim();
  if (q) {
    params.set('q', q);
  }
  if (filters.category !== 'all' && isPlaceCategory(filters.category)) {
    params.set('category', filters.category);
  }
  if (filters.maxPrice !== null && Number.isFinite(filters.maxPrice) && filters.maxPrice >= 0) {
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

  const encoded = params.toString();
  return encoded ? `?${encoded}` : '';
}

export function countActiveFilters(filters: PlaceFilters): number {
  let count = 0;
  if (filters.q.trim() !== '') count += 1;
  if (filters.category !== 'all') count += 1;
  if (filters.maxPrice !== null) count += 1;
  if (filters.minRating !== null) count += 1;
  if (filters.time !== 'any') count += 1;
  return count;
}

export function hasActiveFilters(filters: PlaceFilters): boolean {
  return countActiveFilters(filters) > 0;
}

export function getTimeStatusLabel(time: TimeFilter): string | null {
  if (time === 'now') return 'Open now · IST';
  if (isValidTimeString(time)) return `Open at ${formatTime(time)} IST`;
  return null;
}

function readFiltersFromWindow(): PlaceFilters {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_PLACE_FILTERS };
  }
  return parseFiltersFromSearch(window.location.search);
}

function writeFiltersToWindow(filters: PlaceFilters): void {
  if (typeof window === 'undefined') {
    return;
  }

  const merged = new URLSearchParams(window.location.search);
  for (const key of FILTER_PARAM_KEYS) {
    merged.delete(key);
  }
  const serialized = new URLSearchParams(serializeFiltersToSearch(filters));
  for (const [key, value] of serialized.entries()) {
    merged.set(key, value);
  }

  const nextSearch = merged.toString();
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;

  if (nextUrl !== currentUrl) {
    window.history.replaceState(null, '', nextUrl);
  }
  window.dispatchEvent(new CustomEvent(FILTER_SYNC_EVENT, { detail: filters }));
}

function filtersEqual(a: PlaceFilters, b: PlaceFilters): boolean {
  return (
    a.q === b.q &&
    a.category === b.category &&
    a.maxPrice === b.maxPrice &&
    a.minRating === b.minRating &&
    a.time === b.time
  );
}

export interface UsePlaceFiltersResult {
  filters: PlaceFilters;
  activeCount: number;
  isFiltered: boolean;
  setQuery: (q: string) => void;
  setCategory: (category: CategoryFilter) => void;
  setMaxPrice: (maxPrice: number | null) => void;
  setMinRating: (minRating: number | null) => void;
  setTime: (time: TimeFilter) => void;
  setFilters: (updater: PlaceFilters | ((prev: PlaceFilters) => PlaceFilters)) => void;
  clearFilters: () => void;
}

export function usePlaceFilters(): UsePlaceFiltersResult {
  const [filters, setFiltersState] = useState<PlaceFilters>(readFiltersFromWindow);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const syncFromUrl = () => {
      const next = readFiltersFromWindow();
      setFiltersState((prev) => (filtersEqual(prev, next) ? prev : next));
    };

    const syncFromEvent = (event: Event) => {
      const detail = (event as CustomEvent<PlaceFilters | undefined>).detail;
      if (detail) {
        setFiltersState((prev) => (filtersEqual(prev, detail) ? prev : detail));
      } else {
        syncFromUrl();
      }
    };

    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener(FILTER_SYNC_EVENT, syncFromEvent);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener(FILTER_SYNC_EVENT, syncFromEvent);
    };
  }, []);

  const setFilters = useCallback(
    (updater: PlaceFilters | ((prev: PlaceFilters) => PlaceFilters)) => {
      setFiltersState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        writeFiltersToWindow(next);
        return next;
      });
    },
    [],
  );

  const setQuery = useCallback(
    (q: string) => setFilters((prev) => ({ ...prev, q })),
    [setFilters],
  );

  const setCategory = useCallback(
    (category: CategoryFilter) => setFilters((prev) => ({ ...prev, category })),
    [setFilters],
  );

  const setMaxPrice = useCallback(
    (maxPrice: number | null) => setFilters((prev) => ({ ...prev, maxPrice })),
    [setFilters],
  );

  const setMinRating = useCallback(
    (minRating: number | null) => setFilters((prev) => ({ ...prev, minRating })),
    [setFilters],
  );

  const setTime = useCallback(
    (time: TimeFilter) => setFilters((prev) => ({ ...prev, time })),
    [setFilters],
  );

  const clearFilters = useCallback(() => {
    setFilters({ ...DEFAULT_PLACE_FILTERS });
  }, [setFilters]);

  const activeCount = countActiveFilters(filters);

  return {
    filters,
    activeCount,
    isFiltered: activeCount > 0,
    setQuery,
    setCategory,
    setMaxPrice,
    setMinRating,
    setTime,
    setFilters,
    clearFilters,
  };
}
