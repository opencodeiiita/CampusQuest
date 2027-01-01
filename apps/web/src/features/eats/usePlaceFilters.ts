import { PLACE_CATEGORIES, isOpenAt, type PlaceCategory } from '@campusquest/shared';
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { playSfx } from '../../lib/audio';
import {
  formatTime,
  getPlacePrices,
  isPrice,
  TIME_PATTERN,
  type Place,
} from '../../lib/mockPlaces';

export interface PlaceFilters {
  q: string;
  category: 'all' | PlaceCategory;
  maxPrice: number | null;
  minRating: number | null;
  time: string;
}

export interface FilterablePlace extends Partial<Omit<Place, 'tags'>> {
  tags?: readonly string[] | string;
  rating?: number | null;
  avgRating?: number | null;
}

export const DEFAULT_PLACE_FILTERS: PlaceFilters = {
  q: '',
  category: 'all',
  maxPrice: null,
  minRating: null,
  time: 'any',
};

export const PRESET_3AM = '03:00';
const IST_OFFSET_MS = 330 * 60_000;
const FILTER_CHANGE = 'campusquest:filters';

export function buildIstTimestamp(time: string, referenceDate = new Date()): Date {
  if (!TIME_PATTERN.test(time) || !Number.isFinite(referenceDate.getTime())) {
    throw new RangeError('Invalid IST date or time');
  }
  // UTC may still be on the previous day when it's already morning on campus.
  const day = new Date(referenceDate.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
  return new Date(`${day}T${time}:00+05:30`);
}

export function getPlaceMinPrice(place: FilterablePlace): number | null {
  return getPlacePrices(place)?.low ?? null;
}

function validRating(rating: unknown): rating is number {
  return typeof rating === 'number' && rating >= 1 && rating <= 5;
}

export function getPlaceRating(place: FilterablePlace): number | null {
  // The API explicitly returns null for a place with no reviews.
  const rating =
    place.averageRating === undefined ? (place.rating ?? place.avgRating) : place.averageRating;
  return validRating(rating) ? rating : null;
}

function matchesSearch(place: FilterablePlace, words: string[]) {
  const fields = [
    place.name,
    place.description,
    place.zone,
    place.address,
    place.category,
    ...(Array.isArray(place.tags) ? place.tags : [place.tags]),
    ...(Array.isArray(place.items) ? place.items : []).flatMap((item) => [
      item?.name,
      item?.category,
    ]),
  ];
  const text = fields
    .filter((field) => typeof field === 'string')
    .join(' ')
    .toLowerCase();
  return words.every((word) => text.includes(word));
}

export interface FilterTime {
  at: Date;
  label: string;
}

// Cards, Leaflet popups and the open detail sheet all read the same instant.
export const FilterTimeContext = createContext<FilterTime | undefined>(undefined);

function resolveTime(time: string, reference: Date): FilterTime | undefined {
  if (time === 'now') return { at: reference, label: 'now' };
  if (TIME_PATTERN.test(time)) {
    return { at: buildIstTimestamp(time, reference), label: `at ${formatTime(time)} IST` };
  }
}

export function statusAt(place: Pick<FilterablePlace, 'hours'>, time: FilterTime) {
  if (!Array.isArray(place.hours) || !place.hours.length) return 'Hours unlisted';
  try {
    return isOpenAt(place.hours, time.at) ? 'Open' : 'Closed';
  } catch {
    // A bad schedule affects only this place.
    return 'Hours unlisted';
  }
}

export function filterPlaces<T extends FilterablePlace>(
  places: readonly (T | null | undefined)[],
  filters: PlaceFilters,
  referenceDate = new Date(),
): T[] {
  const { q, category, maxPrice, minRating, time } = filters;
  const words = q.trim().toLowerCase().split(/\s+/);
  const target = resolveTime(time, referenceDate);

  return places.filter((place): place is T => {
    if (!place) return false;
    if (category !== 'all' && place.category !== category) return false;
    if (words[0] && !matchesSearch(place, words)) return false;
    if (maxPrice !== null && (getPlaceMinPrice(place) ?? Infinity) > maxPrice) return false;
    if (minRating !== null && (getPlaceRating(place) ?? 0) < minRating) return false;
    return !target || statusAt(place, target) === 'Open';
  });
}

function normalizeFilters(
  input: Omit<PlaceFilters, 'category'> & { category: string },
): PlaceFilters {
  const { q, category, maxPrice, minRating, time } = input;
  return {
    q: q.includes('\uFFFD') ? '' : q.trim(),
    category: PLACE_CATEGORIES.find((value) => value === category) ?? 'all',
    maxPrice: maxPrice !== null && isPrice(maxPrice) ? maxPrice : null,
    minRating: validRating(minRating) ? minRating : null,
    time: time === 'now' || TIME_PATTERN.test(time) ? time : 'any',
  };
}

export function parseFiltersFromSearch(search: string): PlaceFilters {
  const params = new URLSearchParams(search);
  const read = (key: keyof PlaceFilters) => params.get(key)?.trim() ?? '';
  const price = read('maxPrice');
  const rating = read('minRating');
  return normalizeFilters({
    q: read('q'),
    category: read('category').toLowerCase(),
    maxPrice: /^\d+$/.test(price) ? Number(price) : null,
    minRating: /^\d+(\.\d+)?$/.test(rating) ? Number(rating) : null,
    time: read('time').toLowerCase(),
  });
}

export function serializeFiltersToSearch(filters: PlaceFilters, existingSearch = ''): string {
  const params = new URLSearchParams(existingSearch);
  for (const key of Object.keys(DEFAULT_PLACE_FILTERS)) params.delete(key);
  const { q, category, maxPrice, minRating, time } = normalizeFilters(filters);
  if (q) params.set('q', q);
  if (category !== 'all') params.set('category', category);
  if (maxPrice !== null) params.set('maxPrice', String(maxPrice));
  if (minRating !== null) params.set('minRating', String(minRating));
  if (time !== 'any') params.set('time', time);
  return params.size ? `?${params}` : '';
}

export function countActiveFilters(filters: PlaceFilters): number {
  return [
    filters.q.trim(),
    filters.category !== 'all',
    filters.maxPrice !== null,
    filters.minRating !== null,
    filters.time !== 'any',
  ].filter(Boolean).length;
}

function readFilters() {
  return typeof window === 'undefined'
    ? DEFAULT_PLACE_FILTERS
    : parseFiltersFromSearch(window.location.search);
}

// replaceState doesn't fire popstate. Keep native links (including Cmd/Ctrl-click) current.
function subscribeToSearch(notify: () => void) {
  window.addEventListener('popstate', notify);
  window.addEventListener(FILTER_CHANGE, notify);
  return () => {
    window.removeEventListener('popstate', notify);
    window.removeEventListener(FILTER_CHANGE, notify);
  };
}

export function usePlaceFilterSearch() {
  return useSyncExternalStore(
    subscribeToSearch,
    () => serializeFiltersToSearch(readFilters()),
    () => '',
  );
}

// Open Now changes on minute boundaries. A fixed time changes only at IST midnight.
function useFilterClock(time: string) {
  const period = time === 'now' ? 60_000 : time === 'any' ? 0 : 86_400_000;
  const subscribe = useCallback(
    (notify: () => void) => {
      if (!period) return () => {};
      let timer: number;
      function schedule() {
        window.clearTimeout(timer);
        const delay = period - ((Date.now() + IST_OFFSET_MS) % period);
        timer = window.setTimeout(refresh, delay);
      }
      function refresh() {
        notify();
        schedule();
      }
      schedule();
      document.addEventListener('visibilitychange', refresh);
      return () => {
        window.clearTimeout(timer);
        document.removeEventListener('visibilitychange', refresh);
      };
    },
    [period],
  );

  function snapshot() {
    const now = Date.now();
    return period ? now - ((now + IST_OFFSET_MS) % period) : 0;
  }
  return useSyncExternalStore(subscribe, snapshot, () => 0);
}

export function usePlaceFilters<T extends FilterablePlace>(places: readonly T[]) {
  const [filters, setFilters] = useState(readFilters);
  const [editingTime, setEditingTime] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const clock = useFilterClock(filters.time);

  useEffect(() => {
    const { pathname, search, hash } = window.location;
    const next = serializeFiltersToSearch(filters, search);
    if (next !== search) {
      window.history.replaceState(window.history.state, '', pathname + next + hash);
      window.dispatchEvent(new Event(FILTER_CHANGE));
    }
  }, [filters]);

  useEffect(() => {
    function restore() {
      setFilters(readFilters());
      setEditingTime(false);
    }
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);

  function update<K extends keyof PlaceFilters>(key: K, value: PlaceFilters[K]) {
    setFilters((current) => (current[key] === value ? current : { ...current, [key]: value }));
  }

  function clearFilters() {
    playSfx('click');
    setFilters(DEFAULT_PLACE_FILTERS);
    setMobileOpen(false);
    setEditingTime(false);
    searchRef.current?.focus();
  }

  const filteredPlaces = useMemo(
    () => filterPlaces(places, filters, new Date(clock)),
    [places, filters, clock],
  );
  const filterTime = useMemo(
    () => resolveTime(filters.time, new Date(clock)),
    [filters.time, clock],
  );

  return {
    filteredPlaces,
    filterTime,
    controls: {
      filters,
      update,
      clearFilters,
      searchRef,
      editingTime,
      setEditingTime,
      mobileOpen,
      setMobileOpen,
    },
  };
}
