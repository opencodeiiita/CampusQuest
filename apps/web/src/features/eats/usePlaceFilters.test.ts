// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockPlaces } from '../../lib/mockPlaces';
import {
  DEFAULT_PLACE_FILTERS,
  PRESET_3AM,
  buildIstTimestamp,
  countActiveFilters,
  evaluatePlaceOpenStatus,
  filterPlaces,
  formatCollapsedSummary,
  getPlaceEffectivePrice,
  getPlaceRating,
  getTimeContextLabel,
  matchesPlaceFilters,
  parseFiltersFromSearch,
  resolveFilterDate,
  resolveFilterTime,
  serializeFiltersToSearch,
  usePlaceFilters,
  type FilterablePlace,
  type PlaceFilters,
} from './usePlaceFilters';

const RATED_PLACES: FilterablePlace[] = [
  {
    ...mockPlaces[0]!, // BH-1 Nescafe & Night Canteen (food, items 30-50, 18:00-03:30 daily)
    averageRating: 4.5,
    tags: ['late-night', 'maggi', 'hostel'],
  },
  {
    ...mockPlaces[1]!, // Jhalwa Chauraha Chai (food, items 15-24, Mon/Sat 06:30-22:00)
    averageRating: undefined,
    rating: 4.1,
    tags: ['chai', 'budget', 'street-food'],
  },
  {
    ...mockPlaces[2]!, // Saraswati Gate Medical (essentials, items 22-65, Sun/Mon/Wed/Fri 08:00-01:00)
    averageRating: undefined,
    avgRating: 3.4,
    tags: ['pharmacy', 'urgent'],
  },
  {
    ...mockPlaces[4]!, // Central Library (study, free, Mon-Fri 08:00-02:00)
    averageRating: 4.8,
    tags: 'quiet ac exams',
  },
  {
    ...mockPlaces[6]!, // Lecture Hall Complex (campus, free, Mon 08:00-21:00) - intentionally unrated
    averageRating: undefined,
    tags: ['labs'],
  },
];

// Tuesday, 2026-12-29 14:00:00 IST (08:30:00 UTC)
const TUESDAY_IST = new Date('2026-12-29T14:00:00+05:30');
// Sunday, 2026-12-27 14:00:00 IST
const SUNDAY_IST = new Date('2026-12-27T14:00:00+05:30');

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('buildIstTimestamp & resolveFilterTime', () => {
  it('constructs explicit +05:30 IST timestamps independent of host timezone', () => {
    // 2026-12-30T20:00:00Z is 2026-12-31T01:30:00+05:30 (already Dec 31 in IST)
    const utcEvening = new Date('2026-12-30T20:00:00.000Z');
    const threeAmIst = buildIstTimestamp('03:00', utcEvening);
    expect(threeAmIst.toISOString()).toBe('2026-12-30T21:30:00.000Z');

    // Exact IST midnight rollover: 2026-12-30T18:30:00.000Z === 2026-12-31T00:00:00+05:30
    const istMidnight = new Date('2026-12-30T18:30:00.000Z');
    expect(buildIstTimestamp('00:00', istMidnight).toISOString()).toBe('2026-12-30T18:30:00.000Z');
    expect(buildIstTimestamp('23:59', istMidnight).toISOString()).toBe('2026-12-31T18:29:00.000Z');
  });

  it('rejects malformed times and invalid reference dates', () => {
    expect(() => buildIstTimestamp('25:00', TUESDAY_IST)).toThrow(RangeError);
    expect(() => buildIstTimestamp('3:00', TUESDAY_IST)).toThrow(RangeError);
    expect(() => buildIstTimestamp('03:00', new Date('invalid'))).toThrow(RangeError);
    expect(resolveFilterDate('any', TUESDAY_IST)).toBeNull();
    expect(resolveFilterDate('invalid', TUESDAY_IST)).toBeNull();
    expect(resolveFilterDate('now', TUESDAY_IST)).toBe(TUESDAY_IST);
    expect(resolveFilterTime('03:00', TUESDAY_IST)?.badgeSuffix).toBe('at 3:00 AM IST');
  });
});

describe('price, rating, and status helpers', () => {
  it('uses lowest available menu price and falls back to avgCostForTwo', () => {
    expect(getPlaceEffectivePrice(mockPlaces[0]!)).toBe(30);
    expect(getPlaceEffectivePrice(mockPlaces[3]!)).toBe(0);

    const unavailableCheapest: FilterablePlace = {
      ...mockPlaces[0]!,
      items: [
        { id: '1', name: 'Sold out chai', priceInr: 10, isAvailable: false },
        { id: '2', name: 'Coffee', priceInr: 55, isAvailable: true },
      ],
    };
    expect(getPlaceEffectivePrice(unavailableCheapest)).toBe(55);

    const allUnavailableFallback: FilterablePlace = {
      ...mockPlaces[0]!,
      avgCostForTwo: 140,
      items: [{ id: '1', name: 'Sold out chai', priceInr: 10, isAvailable: false }],
    };
    expect(getPlaceEffectivePrice(allUnavailableFallback)).toBe(140);

    const unlistedPrice = {
      ...mockPlaces[3]!,
      avgCostForTwo: undefined as unknown as number,
      items: [],
    };
    expect(getPlaceEffectivePrice(unlistedPrice)).toBeNull();
  });

  it('respects explicit API averageRating: null and enforces 1–5 rating bounds', () => {
    expect(getPlaceRating(RATED_PLACES[0]!)).toBe(4.5);
    expect(getPlaceRating(RATED_PLACES[1]!)).toBe(4.1);
    expect(getPlaceRating(RATED_PLACES[2]!)).toBe(3.4);
    expect(getPlaceRating(RATED_PLACES[4]!)).toBeNull();
    expect(getPlaceRating({ ...mockPlaces[0]!, averageRating: null, rating: 5 })).toBeNull();
    expect(getPlaceRating({ ...mockPlaces[0]!, averageRating: 0 })).toBeNull();
    expect(getPlaceRating({ ...mockPlaces[0]!, averageRating: 6 })).toBeNull();
    expect(getPlaceRating({ ...mockPlaces[0]!, averageRating: -1 })).toBeNull();
    expect(getPlaceRating({ ...mockPlaces[0]!, averageRating: Number.NaN })).toBeNull();
  });

  it('evaluates Open, Closed, and Hours unlisted via isOpenAt()', () => {
    const timeCtx = resolveFilterTime('03:00', TUESDAY_IST)!;
    expect(evaluatePlaceOpenStatus(mockPlaces[0]!, timeCtx)).toBe('Open');
    expect(evaluatePlaceOpenStatus(mockPlaces[1]!, timeCtx)).toBe('Closed');
    expect(evaluatePlaceOpenStatus({ hours: [] }, timeCtx)).toBe('Hours unlisted');
  });
});

describe('filterPlaces & matchesPlaceFilters', () => {
  it('matches search case-insensitively and tolerates extra whitespace across name, description, tags, and items', () => {
    expect(
      filterPlaces(RATED_PLACES, { ...DEFAULT_PLACE_FILTERS, q: 'NESCAFE' }).map((p) => p.slug),
    ).toEqual(['bh1-nescafe-night-canteen']);

    expect(
      filterPlaces(RATED_PLACES, { ...DEFAULT_PLACE_FILTERS, q: '  power   outlets  ' }).map(
        (p) => p.slug,
      ),
    ).toEqual(['iiita-central-library-night-room']);

    expect(
      filterPlaces(RATED_PLACES, { ...DEFAULT_PLACE_FILTERS, q: 'street-food' }).map((p) => p.slug),
    ).toEqual(['jhalwa-chauraha-chai-corner']);

    expect(
      filterPlaces(RATED_PLACES, { ...DEFAULT_PLACE_FILTERS, q: 'exams' }).map((p) => p.slug),
    ).toEqual(['iiita-central-library-night-room']);

    expect(
      filterPlaces(RATED_PLACES, { ...DEFAULT_PLACE_FILTERS, q: 'bh-1 maggi' }).map((p) => p.slug),
    ).toEqual(['bh1-nescafe-night-canteen']);

    expect(
      matchesPlaceFilters(
        {
          ...mockPlaces[0]!,
          name: 'Alpha',
          description: 'Beta',
          zone: '',
          address: '',
          items: [],
        },
        { ...DEFAULT_PLACE_FILTERS, q: 'AlphaBeta' },
      ),
    ).toBe(false);
  });

  it('filters by category', () => {
    const food = filterPlaces(mockPlaces, { ...DEFAULT_PLACE_FILTERS, category: 'food' });
    expect(food.map((p) => p.slug)).toEqual([
      'bh1-nescafe-night-canteen',
      'jhalwa-chauraha-chai-corner',
    ]);
  });

  it('filters by maxPrice inclusively (including maxPrice=0 for Free) and ignores unlisted prices', () => {
    const expensiveSpot: FilterablePlace = {
      ...mockPlaces[0]!,
      slug: 'premium-cafe',
      avgCostForTwo: 300,
      items: [{ id: 'p1', name: 'Latte', priceInr: 180 }],
    };
    const boundarySpot: FilterablePlace = {
      ...mockPlaces[0]!,
      slug: 'exact-50',
      avgCostForTwo: 100,
      items: [{ id: 'p2', name: 'Snack', priceInr: 50 }],
    };
    const freeSpot: FilterablePlace = {
      ...mockPlaces[3]!,
      slug: 'free-spot',
      avgCostForTwo: 0,
      items: [],
    };
    const unlistedSpot = {
      ...mockPlaces[3]!,
      slug: 'unlisted-spot',
      avgCostForTwo: undefined as unknown as number,
      items: [],
    };

    const freeOnly = filterPlaces([expensiveSpot, boundarySpot, freeSpot, unlistedSpot], {
      ...DEFAULT_PLACE_FILTERS,
      maxPrice: 0,
    });
    expect(freeOnly.map((p) => p.slug)).toEqual(['free-spot']);

    const under50 = filterPlaces([expensiveSpot, boundarySpot, freeSpot, unlistedSpot], {
      ...DEFAULT_PLACE_FILTERS,
      maxPrice: 50,
    });
    expect(under50.map((p) => p.slug)).toEqual(['exact-50', 'free-spot']);
  });

  it('filters by minRating and excludes unrated places when active', () => {
    const fourPlus = filterPlaces(RATED_PLACES, { ...DEFAULT_PLACE_FILTERS, minRating: 4 });
    expect(fourPlus.map((p) => p.slug)).toEqual([
      'bh1-nescafe-night-canteen',
      'jhalwa-chauraha-chai-corner',
      'iiita-central-library-night-room',
    ]);

    const threePlus = filterPlaces(RATED_PLACES, { ...DEFAULT_PLACE_FILTERS, minRating: 3 });
    expect(threePlus).toHaveLength(4);
    expect(threePlus.some((p) => p.slug === 'admin-lecture-hall-complex')).toBe(false);
  });

  it('filters "Open at 3 AM", closing-time boundaries, and 24/7 + overnight schedules via isOpenAt()', () => {
    // Tuesday 03:00 IST: BH-1 Nescafe (18:00-03:30) and 24/7 Health Centre are open
    const tuesday3am = filterPlaces(
      mockPlaces,
      { ...DEFAULT_PLACE_FILTERS, time: PRESET_3AM },
      TUESDAY_IST,
    );
    expect(tuesday3am.map((p) => p.slug)).toEqual([
      'bh1-nescafe-night-canteen',
      'iiita-health-centre',
    ]);

    // Closing-time boundary for BH-1 (closes 03:30): open at 03:29, closed at 03:30
    expect(
      filterPlaces(mockPlaces, { ...DEFAULT_PLACE_FILTERS, time: '03:29' }, TUESDAY_IST).map(
        (p) => p.slug,
      ),
    ).toEqual(['bh1-nescafe-night-canteen', 'iiita-health-centre']);
    expect(
      filterPlaces(mockPlaces, { ...DEFAULT_PLACE_FILTERS, time: '03:30' }, TUESDAY_IST).map(
        (p) => p.slug,
      ),
    ).toEqual(['iiita-health-centre']);

    // Sunday 03:00 IST: BH-1 + Health Centre (24/7)
    const sunday3am = filterPlaces(
      mockPlaces,
      { ...DEFAULT_PLACE_FILTERS, time: PRESET_3AM },
      SUNDAY_IST,
    );
    expect(sunday3am.map((p) => p.slug)).toEqual([
      'bh1-nescafe-night-canteen',
      'iiita-health-centre',
    ]);
  });

  it('supports "Open Now", custom IST times, and malformed place hours safely', () => {
    const tuesday0130 = filterPlaces(
      mockPlaces,
      { ...DEFAULT_PLACE_FILTERS, time: '01:30' },
      TUESDAY_IST,
    );
    expect(tuesday0130.map((p) => p.slug)).toEqual([
      'bh1-nescafe-night-canteen',
      'iiita-health-centre',
      'iiita-central-library-night-room',
    ]);

    const mondayNight = new Date('2026-12-28T21:30:00+05:30');
    const openNow = filterPlaces(
      mockPlaces,
      { ...DEFAULT_PLACE_FILTERS, time: 'now' },
      mondayNight,
    );
    expect(openNow.map((p) => p.slug)).toEqual([
      'bh1-nescafe-night-canteen',
      'jhalwa-chauraha-chai-corner',
      'saraswati-gate-medical-store',
      'iiita-health-centre',
      'iiita-central-library-night-room',
    ]);

    const brokenHoursPlace: FilterablePlace = {
      ...mockPlaces[0]!,
      slug: 'broken-hours',
      hours: [{ dayOfWeek: 99, openTime: 'bad', closeTime: 'bad' }],
    };
    expect(
      filterPlaces([brokenHoursPlace], { ...DEFAULT_PLACE_FILTERS, time: '03:00' }, TUESDAY_IST),
    ).toEqual([]);
  });

  it('applies all active filters together', () => {
    const combined: PlaceFilters = {
      q: 'maggi',
      category: 'food',
      maxPrice: 50,
      minRating: 4,
      time: PRESET_3AM,
    };
    const results = filterPlaces(RATED_PLACES, combined, TUESDAY_IST);
    expect(results.map((p) => p.slug)).toEqual(['bh1-nescafe-night-canteen']);
  });
});

describe('URL serialization, parsing, and summary labels', () => {
  it('round-trips valid parameters (including maxPrice=0), omits defaults, and preserves unrelated params', () => {
    const filters: PlaceFilters = {
      q: 'chai',
      category: 'food',
      maxPrice: 150,
      minRating: 4,
      time: PRESET_3AM,
    };
    const search = serializeFiltersToSearch(filters);
    expect(search).toBe('?q=chai&category=food&maxPrice=150&minRating=4&time=03%3A00');
    expect(parseFiltersFromSearch(search)).toEqual(filters);
    expect(serializeFiltersToSearch(DEFAULT_PLACE_FILTERS)).toBe('');
    expect(countActiveFilters(filters)).toBe(5);
    expect(countActiveFilters(DEFAULT_PLACE_FILTERS)).toBe(0);

    const freeFilters = parseFiltersFromSearch('?maxPrice=0');
    expect(freeFilters.maxPrice).toBe(0);
    expect(countActiveFilters(freeFilters)).toBe(1);
    expect(serializeFiltersToSearch(freeFilters)).toBe('?maxPrice=0');

    expect(
      serializeFiltersToSearch({ ...DEFAULT_PLACE_FILTERS, time: PRESET_3AM }, '?ref=nav&q=old'),
    ).toBe('?ref=nav&time=03%3A00');
  });

  it('gracefully ignores malformed query parameters', () => {
    expect(
      parseFiltersFromSearch('?q=%20%20&category=unknown&maxPrice=-50&minRating=9&time=25:99'),
    ).toEqual(DEFAULT_PLACE_FILTERS);

    expect(
      parseFiltersFromSearch('?category=FOOD&maxPrice=abc&minRating=NaN&time=midnight'),
    ).toEqual({ ...DEFAULT_PLACE_FILTERS, category: 'food' });

    expect(
      parseFiltersFromSearch('?maxPrice=9999999999999999999999&minRating=0&time=3:00'),
    ).toEqual(DEFAULT_PLACE_FILTERS);
  });

  it('formats time context and collapsed mobile summaries accurately', () => {
    expect(getTimeContextLabel('now')).toBe('Filtered · Open Now (IST)');
    expect(getTimeContextLabel('03:00')).toBe('Filtered · Open at 3:00 AM IST');
    expect(getTimeContextLabel('21:30')).toBe('Filtered · Open at 9:30 PM IST');
    expect(getTimeContextLabel('any')).toContain('Sample');

    expect(
      formatCollapsedSummary({
        q: 'maggi',
        category: 'food',
        maxPrice: 50,
        minRating: 4,
        time: PRESET_3AM,
      }),
    ).toBe('Food · Under ₹50 · 4+ ★ · Open at 3 AM');
  });
});

describe('usePlaceFilters hook & live IST clock', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/eats');
  });

  it('hydrates from URL, updates URL with replaceState without redundant writes, and clears cleanly', () => {
    window.history.replaceState({ from: 'nav' }, '', '/eats?category=food&time=03%3A00#list');
    const replaceSpy = vi.spyOn(window.history, 'replaceState');
    const pushSpy = vi.spyOn(window.history, 'pushState');

    const { result } = renderHook(() =>
      usePlaceFilters(mockPlaces, { referenceDate: TUESDAY_IST }),
    );

    expect(result.current.filters.category).toBe('food');
    expect(result.current.filters.time).toBe('03:00');
    expect(result.current.filteredPlaces.map((p) => p.slug)).toEqual(['bh1-nescafe-night-canteen']);
    expect(replaceSpy).not.toHaveBeenCalled();

    act(() => {
      result.current.setMaxPrice(50);
    });

    expect(window.location.search).toBe('?category=food&maxPrice=50&time=03%3A00');
    expect(window.location.hash).toBe('#list');
    expect(window.history.state).toEqual({ from: 'nav' });
    expect(replaceSpy).toHaveBeenCalledTimes(1);
    expect(pushSpy).not.toHaveBeenCalled();

    act(() => {
      result.current.clearFilters();
    });

    expect(window.location.search).toBe('');
    expect(window.location.hash).toBe('#list');
    expect(result.current.activeFilterCount).toBe(0);
    expect(result.current.filteredPlaces).toHaveLength(mockPlaces.length);
  });

  it('re-hydrates filter state on browser popstate events', () => {
    const { result } = renderHook(() =>
      usePlaceFilters(mockPlaces, { referenceDate: TUESDAY_IST }),
    );

    act(() => {
      window.history.replaceState(null, '', '/eats?category=study');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(result.current.filters.category).toBe('study');
    expect(result.current.filteredPlaces.map((p) => p.slug)).toEqual([
      'iiita-central-library-night-room',
    ]);
  });

  it('refreshes "Open Now" across minute closing boundaries and clears timers on reset', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-29T03:29:59.999+05:30'));
    window.history.replaceState(null, '', '/eats?time=now');

    const { result } = renderHook(() => usePlaceFilters(mockPlaces));
    expect(result.current.filteredPlaces.map((p) => p.slug)).toEqual([
      'bh1-nescafe-night-canteen',
      'iiita-health-centre',
    ]);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.filteredPlaces.map((p) => p.slug)).toEqual(['iiita-health-centre']);

    act(() => {
      result.current.clearFilters();
    });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('refreshes immediately when a suspended tab resumes without rewriting URL history', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-28T17:59:00+05:30'));
    window.history.replaceState(null, '', '/map?time=now');
    const replaceSpy = vi.spyOn(window.history, 'replaceState');

    const { result } = renderHook(() => usePlaceFilters(mockPlaces));
    expect(result.current.filteredPlaces.some((p) => p.slug === 'bh1-nescafe-night-canteen')).toBe(
      false,
    );

    vi.setSystemTime(new Date('2026-12-28T18:15:00+05:30'));
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(result.current.filteredPlaces.some((p) => p.slug === 'bh1-nescafe-night-canteen')).toBe(
      true,
    );
    expect(replaceSpy).not.toHaveBeenCalled();
  });

  it('re-evaluates fixed IST times across midnight rollover and cleans up timers on unmount', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-26T23:59:59+05:30'));
    window.history.replaceState(null, '', '/eats?time=03:00');

    const sundayOnly: FilterablePlace = {
      ...mockPlaces[3]!,
      slug: 'sunday-special',
      hours: [{ dayOfWeek: 0, openTime: '00:00', closeTime: '23:59', crossesMidnight: false }],
    };

    const { result, unmount } = renderHook(() => usePlaceFilters([sundayOnly]));
    expect(result.current.filteredPlaces).toEqual([]);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.filteredPlaces).toEqual([sundayOnly]);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
