import { PLACE_CATEGORIES, isOpenAt, type PlaceCategory } from '@campusquest/shared';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from 'react';
import { formatTime, sampleTimeLabel, type Place } from '../../lib/mockPlaces';

export type PlaceCategoryFilter = 'all' | PlaceCategory;
export type TimeFilterValue = 'any' | 'now' | string;

export interface PlaceFilters {
  q: string;
  category: PlaceCategoryFilter;
  maxPrice: number | null;
  minRating: number | null;
  time: TimeFilterValue;
}

export interface FilterablePlace extends Omit<Place, 'tags'> {
  averageRating?: number | null;
  rating?: number | null;
  avgRating?: number | null;
  tags?: readonly string[] | string;
}

export interface FilterTimeContext {
  date: Date;
  badgeSuffix: string;
  statusSummary: string;
}

export const DEFAULT_PLACE_FILTERS: PlaceFilters = {
  q: '',
  category: 'all',
  maxPrice: null,
  minRating: null,
  time: 'any',
};

export const PRESET_3AM = '03:00';
export const STRICT_TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const PRICE_PRESETS = [
  { label: 'All', value: null },
  { label: 'Under ₹50', value: 50 },
  { label: 'Under ₹150', value: 150 },
] as const;

export const RATING_PRESETS = [
  { label: 'Any', value: null },
  { label: '3+', value: 3 },
  { label: '4+', value: 4 },
] as const;

const IST_OFFSET_MS = 330 * 60 * 1000; // Asia/Kolkata is fixed UTC+05:30 with no DST.
const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const POSITIVE_DECIMAL_RE = /^\d+(?:\.\d+)?$/;
const VALID_CATEGORIES = new Set<string>(PLACE_CATEGORIES);
const MANAGED_PARAMS = ['q', 'category', 'maxPrice', 'minRating', 'time'] as const;
const FILTER_SYNC_EVENT = 'campusquest:place-filters-sync';

/**
 * Builds a Date representing `timeHHMM` on `referenceDate`'s calendar date in IST (+05:30).
 * Uses UTC getters on an IST-shifted epoch so behavior is identical on IST and UTC runners.
 */
export function buildIstTimestamp(timeHHMM: string, referenceDate: Date = new Date()): Date {
  if (!STRICT_TIME_RE.test(timeHHMM)) {
    throw new RangeError(`Invalid 24-hour time: ${timeHHMM}`);
  }
  const ms = referenceDate.getTime();
  if (!Number.isFinite(ms)) {
    throw new RangeError('Invalid reference date');
  }

  const istDate = new Date(ms + IST_OFFSET_MS);
  const year = istDate.getUTCFullYear();
  const month = String(istDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(istDate.getUTCDate()).padStart(2, '0');
  return new Date(`${year}-${month}-${day}T${timeHHMM}:00+05:30`);
}

/**
 * Resolves a TimeFilterValue to a concrete Date + display metadata, or `null` when unset.
 */
export function resolveFilterTime(
  time: TimeFilterValue,
  referenceDate: Date = new Date(),
): FilterTimeContext | null {
  if (time === 'any') return null;

  const validRef = Number.isFinite(referenceDate.getTime()) ? referenceDate : new Date();
  if (time === 'now') {
    return {
      date: validRef,
      badgeSuffix: 'now',
      statusSummary: 'Filtered · Open Now (IST)',
    };
  }

  if (STRICT_TIME_RE.test(time)) {
    const formatted = formatTime(time);
    return {
      date: buildIstTimestamp(time, validRef),
      badgeSuffix: `at ${formatted} IST`,
      statusSummary: `Filtered · Open at ${formatted} IST`,
    };
  }

  return null;
}

/**
 * Resolves a TimeFilterValue to a concrete Date for `isOpenAt()`, or `null` when time filtering is off.
 */
export function resolveFilterDate(
  time: TimeFilterValue,
  referenceDate: Date = new Date(),
): Date | null {
  return resolveFilterTime(time, referenceDate)?.date ?? null;
}

/**
 * Evaluates a place's open/closed status at `filterTime` via shared `isOpenAt()`.
 */
export function evaluatePlaceOpenStatus(
  place: Pick<FilterablePlace, 'hours'>,
  filterTime: FilterTimeContext,
): 'Open' | 'Closed' | 'Hours unlisted' {
  if (!Array.isArray(place?.hours) || place.hours.length === 0) {
    return 'Hours unlisted';
  }
  try {
    return isOpenAt(place.hours, filterTime.date) ? 'Open' : 'Closed';
  } catch {
    return 'Hours unlisted';
  }
}

/**
 * Returns the lowest available menu item price, falling back to `avgCostForTwo`, or `null` if unlisted.
 */
export function getPlaceEffectivePrice(place: FilterablePlace): number | null {
  const items = Array.isArray(place?.items) ? place.items : [];
  const validItemPrices = items
    .filter((item) => item?.isAvailable !== false)
    .map((item) => item?.priceInr)
    .filter(
      (price): price is number => typeof price === 'number' && Number.isFinite(price) && price >= 0,
    );

  if (validItemPrices.length > 0) {
    return Math.min(...validItemPrices);
  }

  const avgCost = place?.avgCostForTwo;
  if (typeof avgCost === 'number' && Number.isFinite(avgCost) && avgCost >= 0) {
    return avgCost;
  }

  return null;
}

/**
 * Extracts a validated 1–5 rating. Explicit `averageRating: null` (unrated in API) takes precedence.
 */
export function getPlaceRating(place: FilterablePlace): number | null {
  const raw =
    place?.averageRating === undefined ? (place?.rating ?? place?.avgRating) : place.averageRating;
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 1 && raw <= 5) {
    return raw;
  }
  return null;
}

function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

function getSearchTokens(query: string): string[] {
  const normalized = normalizeText(query);
  return normalized.length > 0 ? normalized.split(' ') : [];
}

function collectPlaceSearchFields(place: FilterablePlace): string[] {
  const tags: string[] = Array.isArray(place.tags)
    ? place.tags.filter((tag): tag is string => typeof tag === 'string')
    : typeof place.tags === 'string'
      ? [place.tags]
      : [];

  const itemFields: string[] = Array.isArray(place.items)
    ? place.items.flatMap((item) => [item?.name ?? '', item?.category ?? ''])
    : [];

  return [
    place.name ?? '',
    place.description ?? '',
    place.zone ?? '',
    place.address ?? '',
    place.category ?? '',
    ...tags,
    ...itemFields,
  ]
    .filter((field): field is string => typeof field === 'string' && field.trim().length > 0)
    .map(normalizeText);
}

function matchesPlaceWithContext(
  place: FilterablePlace,
  filters: PlaceFilters,
  tokens: readonly string[],
  filterTime: FilterTimeContext | null,
): boolean {
  if (filters.category !== 'all' && place.category !== filters.category) {
    return false;
  }

  if (tokens.length > 0) {
    const haystack = collectPlaceSearchFields(place).join('\n');
    if (!tokens.every((token) => haystack.includes(token))) {
      return false;
    }
  }

  if (filters.maxPrice !== null && Number.isFinite(filters.maxPrice) && filters.maxPrice >= 0) {
    const price = getPlaceEffectivePrice(place);
    if (price === null || price > filters.maxPrice) {
      return false;
    }
  }

  if (filters.minRating !== null && Number.isFinite(filters.minRating) && filters.minRating > 0) {
    const rating = getPlaceRating(place);
    if (rating === null || rating < filters.minRating) {
      return false;
    }
  }

  if (filterTime !== null) {
    return evaluatePlaceOpenStatus(place, filterTime) === 'Open';
  }

  return true;
}

/**
 * Checks whether a single place satisfies all active filters at `referenceDate`.
 */
export function matchesPlaceFilters(
  place: FilterablePlace,
  filters: PlaceFilters,
  referenceDate: Date = new Date(),
): boolean {
  const tokens = getSearchTokens(filters.q);
  const filterTime = resolveFilterTime(filters.time, referenceDate);
  return matchesPlaceWithContext(place, filters, tokens, filterTime);
}

/**
 * Pure filtering function shared by Eats and Map.
 */
export function filterPlaces<T extends FilterablePlace>(
  places: readonly T[],
  filters: PlaceFilters,
  referenceDate: Date = new Date(),
): T[] {
  const tokens = getSearchTokens(filters.q);
  const filterTime = resolveFilterTime(filters.time, referenceDate);
  return places.filter((place) => matchesPlaceWithContext(place, filters, tokens, filterTime));
}

/**
 * Parses URL query parameters into a safe PlaceFilters object, ignoring malformed values.
 */
export function parseFiltersFromSearch(search: string): PlaceFilters {
  const params = new URLSearchParams(search);

  const rawQ = params.get('q') ?? '';
  const q = rawQ.trim().length > 0 ? rawQ.trim() : '';

  const rawCategory = (params.get('category') ?? '').trim().toLowerCase();
  const category: PlaceCategoryFilter = VALID_CATEGORIES.has(rawCategory)
    ? (rawCategory as PlaceCategory)
    : 'all';

  const rawMaxPrice = (params.get('maxPrice') ?? '').trim();
  let maxPrice: number | null = null;
  if (POSITIVE_DECIMAL_RE.test(rawMaxPrice)) {
    const parsed = Number(rawMaxPrice);
    if (Number.isFinite(parsed) && parsed >= 0 && Number.isSafeInteger(Math.trunc(parsed))) {
      maxPrice = parsed;
    }
  }

  const rawMinRating = (params.get('minRating') ?? '').trim();
  let minRating: number | null = null;
  if (POSITIVE_DECIMAL_RE.test(rawMinRating)) {
    const parsed = Number(rawMinRating);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 5) {
      minRating = parsed;
    }
  }

  const rawTime = (params.get('time') ?? '').trim().toLowerCase();
  let time: TimeFilterValue = 'any';
  if (rawTime === 'now') {
    time = 'now';
  } else if (STRICT_TIME_RE.test(rawTime)) {
    time = rawTime;
  }

  return { q, category, maxPrice, minRating, time };
}

/**
 * Serializes active filters into a query string while preserving unrelated query parameters.
 */
export function serializeFiltersToSearch(filters: PlaceFilters, existingSearch = ''): string {
  const params = new URLSearchParams(existingSearch);
  for (const key of MANAGED_PARAMS) {
    params.delete(key);
  }

  const trimmedQ = filters.q.trim();
  if (trimmedQ.length > 0) {
    params.set('q', trimmedQ);
  }

  if (filters.category !== 'all' && VALID_CATEGORIES.has(filters.category)) {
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

  if (filters.time === 'now' || STRICT_TIME_RE.test(filters.time)) {
    params.set('time', filters.time);
  }

  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
}

export function countActiveFilters(filters: PlaceFilters): number {
  let count = 0;
  if (filters.q.trim().length > 0) count += 1;
  if (filters.category !== 'all') count += 1;
  if (filters.maxPrice !== null) count += 1;
  if (filters.minRating !== null) count += 1;
  if (filters.time !== 'any') count += 1;
  return count;
}

export function hasActiveFilters(filters: PlaceFilters): boolean {
  return countActiveFilters(filters) > 0;
}

export function formatBudgetLabel(maxPrice: number): string {
  return maxPrice === 0 ? 'Free' : `Under ₹${maxPrice}`;
}

export function formatCollapsedSummary(filters: PlaceFilters): string {
  const parts: string[] = [];
  if (filters.category !== 'all') {
    parts.push(filters.category.charAt(0).toUpperCase() + filters.category.slice(1));
  }
  if (filters.maxPrice !== null) {
    parts.push(formatBudgetLabel(filters.maxPrice));
  }
  if (filters.minRating !== null) {
    parts.push(`${filters.minRating}+ ★`);
  }
  if (filters.time === 'now') {
    parts.push('Open Now');
  } else if (filters.time === PRESET_3AM) {
    parts.push('Open at 3 AM');
  } else if (STRICT_TIME_RE.test(filters.time)) {
    parts.push(`Open ${formatTime(filters.time)}`);
  }
  return parts.join(' · ');
}

export function getTimeContextLabel(time: TimeFilterValue): string {
  return resolveFilterTime(time)?.statusSummary ?? sampleTimeLabel;
}

export interface UsePlaceFiltersOptions {
  referenceDate?: Date;
}

export interface UsePlaceFiltersResult<T extends FilterablePlace> {
  filters: PlaceFilters;
  filteredPlaces: T[];
  filterTime: FilterTimeContext | null;
  activeFilterCount: number;
  hasActiveFilters: boolean;
  searchInputRef: RefObject<HTMLInputElement | null>;
  setQuery: (q: string) => void;
  setCategory: (category: PlaceCategoryFilter) => void;
  setMaxPrice: (maxPrice: number | null) => void;
  setMinRating: (minRating: number | null) => void;
  setTime: (time: TimeFilterValue) => void;
  clearFilters: () => void;
}

function readFiltersFromWindow(): PlaceFilters {
  if (typeof window === 'undefined') {
    return DEFAULT_PLACE_FILTERS;
  }
  return parseFiltersFromSearch(window.location.search);
}

function subscribeToPlaceFilterSearch(notify: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('popstate', notify);
  window.addEventListener(FILTER_SYNC_EVENT, notify);
  return () => {
    window.removeEventListener('popstate', notify);
    window.removeEventListener(FILTER_SYNC_EVENT, notify);
  };
}

/**
 * Keeps Navbar links synchronized with active filter params after `replaceState` updates,
 * supporting plain clicks, Cmd/Ctrl+clicks in new tabs, and copied link URLs.
 */
export function usePlaceFilterSearch(): string {
  return useSyncExternalStore(
    subscribeToPlaceFilterSearch,
    () => serializeFiltersToSearch(readFiltersFromWindow()),
    () => '',
  );
}

/**
 * Aligns periodic re-evaluation to IST minute boundaries (`now`) or IST midnight (`HH:MM`),
 * and immediately refreshes on tab resume without creating URL history entries.
 */
function useFilterClock(time: TimeFilterValue, fixedReferenceDate?: Date): number {
  const period =
    fixedReferenceDate !== undefined
      ? 0
      : time === 'now'
        ? MINUTE_MS
        : STRICT_TIME_RE.test(time)
          ? DAY_MS
          : 0;

  const subscribe = useCallback(
    (notify: () => void) => {
      if (!period || typeof window === 'undefined') return () => {};

      let timerId: number | undefined;
      const scheduleNext = () => {
        if (timerId !== undefined) window.clearTimeout(timerId);
        const delay = period - ((Date.now() + IST_OFFSET_MS) % period);
        timerId = window.setTimeout(handleTick, delay);
      };

      const handleTick = () => {
        notify();
        scheduleNext();
      };

      scheduleNext();
      document.addEventListener('visibilitychange', handleTick);

      return () => {
        if (timerId !== undefined) window.clearTimeout(timerId);
        document.removeEventListener('visibilitychange', handleTick);
      };
    },
    [period],
  );

  const getSnapshot = useCallback(() => {
    if (!period) return 0;
    const now = Date.now();
    return now - ((now + IST_OFFSET_MS) % period);
  }, [period]);

  return useSyncExternalStore(subscribe, getSnapshot, () => 0);
}

/**
 * Shared React hook managing place filter state, URL synchronization via `replaceState`,
 * `popstate` hydration, live IST evaluation via `isOpenAt()`, and keyboard focus recovery.
 */
export function usePlaceFilters<T extends FilterablePlace>(
  places: readonly T[],
  options?: UsePlaceFiltersOptions,
): UsePlaceFiltersResult<T> {
  const [filters, setFilters] = useState<PlaceFilters>(readFiltersFromWindow);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const fixedReferenceDate = options?.referenceDate;
  const clockEpoch = useFilterClock(filters.time, fixedReferenceDate);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const nextSearch = serializeFiltersToSearch(filters, window.location.search);
    if (nextSearch !== window.location.search) {
      const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
      window.history.replaceState(window.history.state, '', nextUrl);
      window.dispatchEvent(new Event(FILTER_SYNC_EVENT));
    }
  }, [filters]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      setFilters(parseFiltersFromSearch(window.location.search));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const setQuery = useCallback((q: string) => {
    setFilters((prev) => (prev.q === q ? prev : { ...prev, q }));
  }, []);

  const setCategory = useCallback((category: PlaceCategoryFilter) => {
    setFilters((prev) => (prev.category === category ? prev : { ...prev, category }));
  }, []);

  const setMaxPrice = useCallback((maxPrice: number | null) => {
    setFilters((prev) => (prev.maxPrice === maxPrice ? prev : { ...prev, maxPrice }));
  }, []);

  const setMinRating = useCallback((minRating: number | null) => {
    setFilters((prev) => (prev.minRating === minRating ? prev : { ...prev, minRating }));
  }, []);

  const setTime = useCallback((time: TimeFilterValue) => {
    setFilters((prev) => (prev.time === time ? prev : { ...prev, time }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters(DEFAULT_PLACE_FILTERS);
    searchInputRef.current?.focus();
  }, []);

  const effectiveReferenceDate = useMemo(
    () => fixedReferenceDate ?? (clockEpoch > 0 ? new Date(clockEpoch) : undefined),
    [fixedReferenceDate, clockEpoch],
  );

  const filterTime = useMemo(
    () => resolveFilterTime(filters.time, effectiveReferenceDate),
    [filters.time, effectiveReferenceDate],
  );

  const filteredPlaces = useMemo(
    () => filterPlaces(places, filters, effectiveReferenceDate),
    [places, filters, effectiveReferenceDate],
  );

  const activeFilterCount = useMemo(() => countActiveFilters(filters), [filters]);

  return {
    filters,
    filteredPlaces,
    filterTime,
    activeFilterCount,
    hasActiveFilters: activeFilterCount > 0,
    searchInputRef,
    setQuery,
    setCategory,
    setMaxPrice,
    setMinRating,
    setTime,
    clearFilters,
  };
}
