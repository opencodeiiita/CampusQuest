import { isOpenAt, PLACE_CATEGORIES, type PlaceCategory } from '@campusquest/shared';
import { createContext, useEffect, useRef, useState } from 'react';
import { playSfx } from '../../lib/audio';
import { sampleTimeLabel, type Place } from '../../lib/mockPlaces';

export const PRICES = [25, 50, 150] as const;
export const RATINGS = [3, 4] as const;

export interface PlaceFilters {
  q: string;
  category: PlaceCategory | '';
  maxPrice: (typeof PRICES)[number] | null;
  minRating: (typeof RATINGS)[number] | null;
  time: string; // Empty, "now", or HH:mm in IST.
}

export function parseFilters(search: string): PlaceFilters {
  const params = new URLSearchParams(search);
  const time = params.get('time') ?? '';
  const q = params.get('q') ?? '';
  return {
    q: q.includes('\uFFFD') ? '' : q,
    category: PLACE_CATEGORIES.find((c) => c === params.get('category')) ?? '',
    maxPrice: PRICES.find((price) => String(price) === params.get('maxPrice')) ?? null,
    minRating: RATINGS.find((rating) => String(rating) === params.get('minRating')) ?? null,
    time: /^(now|(?:[01]\d|2[0-3]):[0-5]\d)$/.test(time) ? time : '',
  };
}

export function serializeFilters(filters: PlaceFilters, search = '') {
  const params = new URLSearchParams(search);
  for (const [key, value] of Object.entries(filters)) {
    if (value === '' || value === null) params.delete(key);
    else params.set(key, String(value));
  }
  return params.size ? `?${params}` : '';
}

function filterTime(time: string, now: Date) {
  if (!time) return null;
  if (time === 'now') return now;
  // The campus date may already be tomorrow in IST, even on a UTC host.
  const day = new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
  return new Date(`${day}T${time}:00+05:30`);
}

export const PlaceTimeContext = createContext<Date | null>(null);

export function timeLabel(at: Date | null) {
  if (!at) return sampleTimeLabel;
  return (
    at.toLocaleString('en-US', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      hour: 'numeric',
      minute: '2-digit',
    }) + ' IST'
  );
}

function withinBudget(place: Place, limit: number) {
  const prices = place.items
    .filter(
      (item) => item.isAvailable !== false && Number.isFinite(item.priceInr) && item.priceInr >= 0,
    )
    .map((item) => item.priceInr);
  if (prices.length) return prices.some((price) => price <= limit);
  return place.avgCostForTwo >= 0 && place.avgCostForTwo <= limit;
}

export function filterPlaces(places: readonly Place[], filters: PlaceFilters, now: Date) {
  const at = filterTime(filters.time, now);
  const { category, maxPrice, minRating } = filters;
  const query = filters.q.trim().toLowerCase();
  const results = places.filter((place) => {
    if (category && place.category !== category) return false;
    if (minRating && (place.averageRating ?? 0) < minRating) return false;
    if (maxPrice !== null && !withinBudget(place, maxPrice)) return false;
    if (at && !isOpenAt(place.hours, at)) return false;
    if (!query) return true;

    return [
      place.name,
      place.description,
      place.zone,
      place.address,
      place.category,
      ...(place.tags ?? []),
      ...place.items.flatMap((item) => [item.name, item.category]),
    ].some((field) => field?.toLowerCase().includes(query));
  });
  return { results, at };
}

function readFilters() {
  return parseFilters(typeof window === 'undefined' ? '' : window.location.search);
}

export function usePlaceFilters(places: readonly Place[]) {
  const [filters, setFilters] = useState(readFilters);
  const searchInput = useRef<HTMLInputElement>(null);
  const [minute, setMinute] = useState(0);

  useEffect(() => {
    const restore = () => setFilters(readFilters());
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);

  // Refresh Open Now at minute boundaries and custom times at the start of a new IST day.
  useEffect(() => {
    if (!filters.time) return;
    const id = window.setTimeout(() => setMinute(Date.now()), 60_000 - (Date.now() % 60_000));
    return () => window.clearTimeout(id);
  }, [filters.time, minute]);

  function update(patch: Partial<PlaceFilters>) {
    if (patch.q === undefined) playSfx('click');
    const next = { ...filters, ...patch };
    const { pathname, search, hash } = window.location;
    window.history.replaceState(
      window.history.state,
      '',
      pathname + serializeFilters(next, search) + hash,
    );
    setFilters(next);
  }

  function clear() {
    playSfx('click');
    update(parseFilters(''));
    searchInput.current?.focus();
  }

  return { ...filterPlaces(places, filters, new Date()), filters, update, clear, searchInput };
}
