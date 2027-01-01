// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatPriceRange, mockPlaces } from '../../lib/mockPlaces';
import {
  DEFAULT_PLACE_FILTERS as defaults,
  PRESET_3AM,
  buildIstTimestamp,
  countActiveFilters,
  filterPlaces,
  getPlaceMinPrice,
  getPlaceRating,
  parseFiltersFromSearch,
  serializeFiltersToSearch,
  usePlaceFilters,
  type FilterablePlace,
  type PlaceFilters,
} from './usePlaceFilters';

vi.mock('../../lib/audio', () => ({ playSfx: vi.fn() }));

const tuesday = new Date('2026-12-29T14:00:00+05:30');
const canteen = mockPlaces[0]!;
const tea = mockPlaces[1]!;
const clinic = mockPlaces[3]!;
const library = mockPlaces[4]!;

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/eats');
});

describe('search and combined filters', () => {
  it('keeps the input order and references, even for empty searches and frozen data', () => {
    const places = Object.freeze([Object.freeze({ ...tea }), library, canteen]);
    for (const q of ['', '  \t ']) {
      expect(filterPlaces(places, { ...defaults, q })).toEqual(places);
      expect(countActiveFilters({ ...defaults, q })).toBe(0);
    }
    const food = filterPlaces(places, { ...defaults, category: 'food' });
    expect(food).toEqual([tea, canteen]);
    expect(food[0]).toBe(places[0]);
    expect(places).toEqual([tea, library, canteen]);
  });

  it.each([
    [' NESCAFE  ', canteen],
    ['power   OUTLETS', library],
    ['street-food', tea],
    ['(2 pcs)', tea],
    ['hostel  bun', canteen],
    ['devghat', library],
  ] as const)('finds %s across names, descriptions, tags, dishes and areas', (q, expected) => {
    expect(filterPlaces(mockPlaces, { ...defaults, q })).toEqual([expected]);
  });

  it('treats search punctuation as literal text and ignores missing fields', () => {
    const tagged = { tags: ['C++ & 50% [veg]?'] };
    const q = 'c++ & 50% [veg]?';
    const search = serializeFiltersToSearch({ ...defaults, q });
    expect(parseFiltersFromSearch(search).q).toBe(q);
    expect(filterPlaces([null, undefined, {}, tagged], parseFiltersFromSearch(search))).toEqual([
      tagged,
    ]);
    expect(filterPlaces([tagged], { ...defaults, q: '.*' })).toEqual([]);
    const singleTag = { tags: 'late-night' };
    expect(filterPlaces([singleTag], { ...defaults, q: 'Late' })).toEqual([singleTag]);
  });

  it('requires all five criteria on the same place, including exact price and rating limits', () => {
    const filters: PlaceFilters = {
      q: 'late-night',
      category: 'food',
      maxPrice: 30,
      minRating: 4.5,
      time: PRESET_3AM,
    };
    const misses: FilterablePlace[] = [
      { ...canteen, description: '', tags: [] },
      { ...canteen, category: 'study' },
      { ...canteen, items: [], avgCostForTwo: 31 },
      { ...canteen, averageRating: 4.49 },
      { ...canteen, hours: [] },
    ];
    expect(filterPlaces([...misses, canteen], filters, tuesday)).toEqual([canteen]);
  });

  it('uses only available, valid menu prices before falling back to cost for two', () => {
    const item = { id: '1', name: 'Rice', priceInr: 50 };
    const invalid = [
      { ...item, priceInr: 1, isAvailable: false },
      { ...item, priceInr: -1 },
      { ...item, priceInr: NaN },
      { ...item, priceInr: Infinity },
    ];
    expect(getPlaceMinPrice({ items: [...invalid, item], avgCostForTwo: 20 })).toBe(50);
    expect(getPlaceMinPrice({ items: invalid, avgCostForTwo: 150 })).toBe(150);
    expect(getPlaceMinPrice({ items: invalid })).toBeNull();
    expect(getPlaceMinPrice({ avgCostForTwo: -1 })).toBeNull();
    const costs = [0, 50, 51, 150, 151].map((avgCostForTwo) => ({ avgCostForTwo }));
    const places = [{}, ...costs];
    expect(filterPlaces(places, { ...defaults, maxPrice: 50 })).toEqual(costs.slice(0, 2));
    expect(filterPlaces(places, { ...defaults, maxPrice: 150 })).toEqual(costs.slice(0, 4));
  });

  it('shows the same whole-rupee prices it filters, even when the cheapest item sells out', () => {
    const items = canteen.items.map((item) => ({ ...item, isAvailable: item.priceInr !== 30 }));
    const cafe = { ...canteen, items };
    expect(formatPriceRange(cafe)).toBe('₹45–₹50');
    expect(filterPlaces([cafe], { ...defaults, maxPrice: 44 })).toEqual([]);
    expect(filterPlaces([cafe], { ...defaults, maxPrice: 45 })).toEqual([cafe]);
    for (const avgCostForTwo of [0.5, 10001, Infinity]) {
      expect(getPlaceMinPrice({ avgCostForTwo })).toBeNull();
    }
  });

  it('prefers the API average and excludes missing or invalid reviews only with an active minimum', () => {
    expect(getPlaceRating({ averageRating: 3, rating: 5 })).toBe(3);
    expect(getPlaceRating({ averageRating: null, rating: 5 })).toBeNull();
    const unrated = [{}, ...[null, NaN, 0, 6].map((averageRating) => ({ averageRating }))];
    const rated = [{ avgRating: 3 }, { rating: 4 }, { averageRating: 5 }];
    const places = [...unrated, ...rated];
    expect(filterPlaces(places, defaults)).toEqual(places);
    expect(filterPlaces(places, { ...defaults, minRating: 3 })).toEqual(rated);
    expect(filterPlaces(places, { ...defaults, minRating: 4 })).toEqual(rated.slice(1));
  });
});

describe('IST hours', () => {
  it('uses the campus date at midnight, even across a UTC year boundary', () => {
    const midnight = new Date('2026-12-31T18:30:00Z');
    expect(buildIstTimestamp('00:00', midnight)).toEqual(midnight);
    expect(buildIstTimestamp('03:00', midnight).toISOString()).toBe('2026-12-31T21:30:00.000Z');
    expect(buildIstTimestamp('23:59', midnight).toISOString()).toBe('2027-01-01T18:29:00.000Z');
    expect(() => buildIstTimestamp('24:00', tuesday)).toThrow(RangeError);
    expect(() => buildIstTimestamp('03:00', new Date(NaN))).toThrow(RangeError);
  });

  it('combines Saturday spillover with Sunday full-day hours at 3 AM', () => {
    const sunday = new Date('2026-12-27T13:00:00+05:30');
    const filters = { ...defaults, time: PRESET_3AM };
    expect(filterPlaces(mockPlaces, filters, sunday)).toEqual([canteen, clinic]);
    expect(filterPlaces(mockPlaces, filters, tuesday)).toEqual([canteen, clinic]);
    expect(filterPlaces([clinic], { ...defaults, time: '23:59' }, sunday)).toEqual([clinic]);
  });

  it('uses the previous Saturday at the Sunday boundary, even with no Sunday row', () => {
    const late = {
      hours: [{ dayOfWeek: 6, openTime: '23:30', closeTime: '03:01', crossesMidnight: true }],
    };
    const sunday = new Date('2026-12-26T21:30:00Z');
    expect(filterPlaces([late], { ...defaults, time: 'now' }, sunday)).toEqual([late]);
    expect(filterPlaces([late], { ...defaults, time: PRESET_3AM }, sunday)).toEqual([late]);
    expect(filterPlaces([late], { ...defaults, time: '03:01' }, sunday)).toEqual([]);
  });

  it('honors inclusive opening, exclusive closing and malformed or closed rows', () => {
    const row = { dayOfWeek: 2, openTime: '09:00', closeTime: '12:00' };
    const valid = { hours: [row] };
    const places = [
      {},
      { hours: [{ ...row, isClosed: true }] },
      { hours: [{ ...row, openTime: '?' }] },
      valid,
    ];
    expect(filterPlaces(places, { ...defaults, time: '09:00' }, tuesday)).toEqual([valid]);
    expect(filterPlaces(places, { ...defaults, time: '12:00' }, tuesday)).toEqual([]);
    expect(filterPlaces([library], { ...defaults, time: '01:59' }, tuesday)).toEqual([library]);
    expect(filterPlaces([library], { ...defaults, time: '02:00' }, tuesday)).toEqual([]);
  });
});

describe('query strings', () => {
  it('round-trips all five fields and removes only managed parameters on reset', () => {
    const filters: PlaceFilters = {
      q: 'chai',
      category: 'food',
      maxPrice: 75,
      minRating: 3.5,
      time: PRESET_3AM,
    };
    const search = serializeFiltersToSearch(filters, '?ref=a&ref=b&q=old&q=stale');
    expect(search).toBe('?ref=a&ref=b&q=chai&category=food&maxPrice=75&minRating=3.5&time=03%3A00');
    expect(parseFiltersFromSearch(search)).toEqual(filters);
    expect(countActiveFilters(filters)).toBe(5);
    expect(serializeFiltersToSearch(defaults, search)).toBe('?ref=a&ref=b');
    expect(serializeFiltersToSearch(defaults)).toBe('');
  });

  it.each([
    '?q=%E0%A4%A&maxPrice=10001&minRating=Infinity&time=00:60',
    '?maxPrice=4.5&minRating=.5&time=24:00',
    '?q=++&category=unknown&maxPrice=-50&minRating=9&time=25:99',
    '?maxPrice=1e2&minRating=NaN&time=midnight',
    '?maxPrice=&minRating=0&time=3:00',
    '?maxPrice=9999999999999999999999&minRating=4stars&time=%ZZ',
  ])('drops invalid values in %s', (search) => {
    expect(parseFiltersFromSearch(search)).toEqual(defaults);
  });

  it('omits invalid outgoing values and collapses duplicate keys without losing valid limits', () => {
    const invalid = { ...defaults, time: '2:30', maxPrice: -1, minRating: NaN };
    expect(serializeFiltersToSearch(invalid, '?ref=campus&time=now')).toBe('?ref=campus');
    const query = '?q=chai&q=stale&minRating=5&maxPrice=10000&category=food';
    expect(serializeFiltersToSearch(parseFiltersFromSearch(query), query)).toBe(
      '?q=chai&category=food&maxPrice=10000&minRating=5',
    );
  });

  it('keeps a zero budget distinct from an unrestricted budget', () => {
    const free = parseFiltersFromSearch('?maxPrice=0');
    expect(countActiveFilters(free)).toBe(1);
    expect(serializeFiltersToSearch(free)).toBe('?maxPrice=0');
    expect(filterPlaces([clinic, tea, {}], free)).toEqual([clinic]);
  });

  it('retains the valid fields of a mixed query', () => {
    expect(parseFiltersFromSearch('?category=FOOD&q=+Tea+&time=NOW&maxPrice=abc')).toEqual({
      ...defaults,
      category: 'food',
      q: 'Tea',
      time: 'now',
    });
  });
});

describe('usePlaceFilters', () => {
  it('batches edits without losing history state, unrelated keys or hash', () => {
    window.history.replaceState({ id: 4 }, '', '/eats?ref=home&time=bad#results');
    const push = vi.spyOn(window.history, 'pushState');
    const replace = vi.spyOn(window.history, 'replaceState');
    const { result, rerender } = renderHook(() => usePlaceFilters(mockPlaces));
    expect(window.location.search).toBe('?ref=home');
    act(() => {
      result.current.controls.update('category', 'food');
      result.current.controls.update('maxPrice', 20);
    });
    expect(result.current.filteredPlaces).toEqual([tea]);
    expect(window.location.search).toBe('?ref=home&category=food&maxPrice=20');
    const previous = result.current.filteredPlaces;
    rerender();
    expect(result.current.filteredPlaces).toBe(previous);
    act(() => result.current.controls.clearFilters());
    expect(result.current.controls.filters).toEqual(defaults);
    expect(window.location.search).toBe('?ref=home');
    expect(window.location.hash).toBe('#results');
    expect(window.history.state).toEqual({ id: 4 });
    expect(replace).toHaveBeenCalledTimes(3);
    expect(push).not.toHaveBeenCalled();
  });

  it('refreshes Open Now at the next wall-clock minute and stops on reset', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-29T03:29:59.999+05:30'));
    window.history.replaceState(null, '', '/eats?time=now');
    const { result } = renderHook(() => usePlaceFilters(mockPlaces));
    expect(result.current.filteredPlaces).toEqual([canteen, clinic]);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.filteredPlaces).toEqual([clinic]);
    act(() => result.current.controls.clearFilters());
    expect(vi.getTimerCount()).toBe(0);
  });

  it('refreshes immediately after a suspended tab resumes without writing history', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-28T17:59:00+05:30'));
    window.history.replaceState(null, '', '/map?time=now');
    const replace = vi.spyOn(window.history, 'replaceState');
    const { result } = renderHook(() => usePlaceFilters(mockPlaces));
    expect(result.current.filteredPlaces).not.toContain(canteen);
    vi.setSystemTime(new Date('2026-12-28T18:15:00+05:30'));
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current.filteredPlaces).toContain(canteen);
    expect(replace).not.toHaveBeenCalled();
  });

  it('re-evaluates fixed times at IST midnight and disposes the clock on unmount', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-26T23:59:59+05:30'));
    window.history.replaceState(null, '', '/eats?time=03:00');
    const sundayOnly = {
      hours: [{ dayOfWeek: 0, openTime: '00:00', closeTime: '23:59' }],
    };
    const places = [sundayOnly, clinic];
    const { result, unmount } = renderHook(() => usePlaceFilters(places));
    expect(result.current.filteredPlaces).toEqual([clinic]);
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.filteredPlaces).toEqual([sundayOnly, clinic]);
    act(() => vi.advanceTimersByTime(86_400_000));
    expect(result.current.filteredPlaces).toEqual([clinic]);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
