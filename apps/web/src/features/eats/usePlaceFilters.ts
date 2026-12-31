import { isOpenAt, PLACE_CATEGORIES } from '@campusquest/shared';
import { createContext, useEffect, useState } from 'react';
import { mockPlaces, type Place } from '../../lib/mockPlaces';

// A time-filtered result has already passed isOpenAt. Its badges must not show sample hours.
export const FilterTime = createContext('');

export const emptyFilters = { q: '', category: '', maxPrice: '', minRating: '', time: '' };
export type PlaceFilters = typeof emptyFilters;

export function parseFilters(search: string): PlaceFilters {
  const params = new URLSearchParams(search);
  const time = params.get('time') ?? '';
  const maxPrice = params.get('maxPrice') ?? '';
  const minRating = params.get('minRating') ?? '';
  return {
    q: params.get('q') ?? '',
    category: PLACE_CATEGORIES.find((category) => category === params.get('category')) ?? '',
    maxPrice: ['25', '50', '150'].includes(maxPrice) ? maxPrice : '',
    minRating: ['3', '4'].includes(minRating) ? minRating : '',
    time: /^(now|([01]\d|2[0-3]):[0-5]\d)$/.test(time) ? time : '',
  };
}

export function serializeFilters(filters: PlaceFilters, search = '') {
  const params = new URLSearchParams(search);
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  return params.toString();
}

const istDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function filterPlaces(places: Place[], filters: PlaceFilters, now: Date) {
  const { category, maxPrice, minRating, time } = filters;
  const query = filters.q.trim().toLowerCase();
  const target = !time || time === 'now' ? now : `${istDate.format(now)}T${time}:00+05:30`;

  return places.filter((place) => {
    if (category && category !== place.category) return false;
    if (minRating && (place.averageRating ?? 0) < Number(minRating)) return false;
    if (maxPrice) {
      const affordable = place.items.length
        ? place.items.some((item) => item.priceInr <= Number(maxPrice))
        : place.avgCostForTwo <= Number(maxPrice);
      if (!affordable) return false;
    }
    if (time && !isOpenAt(place.hours, target)) return false;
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

function readFilters() {
  return typeof window === 'undefined' ? emptyFilters : parseFilters(window.location.search);
}

export function usePlaceFilters() {
  const [filters, setFilters] = useState(readFilters);
  const [, refresh] = useState(0);

  useEffect(() => {
    const restore = () => setFilters(readFilters());
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);

  useEffect(() => {
    if (!filters.time) return;
    const timer = window.setInterval(() => refresh((tick) => tick + 1), 60_000);
    return () => window.clearInterval(timer);
  }, [filters.time]);

  function update(changes: Partial<PlaceFilters>) {
    const next = { ...filters, ...changes };
    const url = new URL(window.location.href);
    url.search = serializeFilters(next, url.search);
    window.history.replaceState(window.history.state, '', url);
    setFilters(next);
  }

  return { filters, update, results: filterPlaces(mockPlaces, filters, new Date()) };
}
