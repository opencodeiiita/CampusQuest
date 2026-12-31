// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockPlaces } from '../lib/mockPlaces';
import {
  buildIstDateForTime,
  DEFAULT_FILTERS,
  filterPlaces,
  parseFilterParams,
  serializeFilterParams,
  usePlaceFilters,
  type FilterablePlace,
} from './usePlaceFilters';

beforeEach(() => {
  window.history.replaceState(null, '', '/eats');
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('buildIstDateForTime', () => {
  it('constructs an explicit +05:30 IST timestamp matching the IST calendar date', () => {
    // 2026-06-15 01:00 IST is 2026-06-14 19:30 UTC (different UTC calendar day!).
    const ref = new Date('2026-06-14T19:30:00.000Z');
    const result = buildIstDateForTime('03:00', ref);

    // 2026-06-15 03:00:00+05:30 === 2026-06-14 21:30:00.000Z
    expect(result.toISOString()).toBe('2026-06-14T21:30:00.000Z');
  });

  it('throws RangeError for malformed times', () => {
    expect(() => buildIstDateForTime('25:00')).toThrow(RangeError);
    expect(() => buildIstDateForTime('3am')).toThrow(RangeError);
  });
});

describe('parseFilterParams & serializeFilterParams', () => {
  it('parses valid query parameters cleanly', () => {
    expect(
      parseFilterParams('?q=chai&category=food&maxPrice=150&minRating=4&time=03:00'),
    ).toEqual({
      q: 'chai',
      category: 'food',
      maxPrice: 150,
      minRating: 4,
      time: '03:00',
    });
  });

  it('safely ignores malformed or out-of-range query parameters', () => {
    expect(
      parseFilterParams(
        '?category=spaceship&maxPrice=-50&minRating=99&time=25:99',
      ),
    ).toEqual(DEFAULT_FILTERS);

    expect(
      parseFilterParams('?category=&maxPrice=abc&minRating=high&time=3am'),
    ).toEqual(DEFAULT_FILTERS);

    expect(parseFilterParams('?time=NOW')).toEqual({
      ...DEFAULT_FILTERS,
      time: 'now',
    });
  });

  it('serializes only active non-default filters', () => {
    expect(serializeFilterParams(DEFAULT_FILTERS)).toBe('');
    expect(
      serializeFilterParams({
        q: '  chai ',
        category: 'food',
        maxPrice: 150,
        minRating: 4,
        time: '03:00',
      }),
    ).toBe('q=chai&category=food&maxPrice=150&minRating=4&time=03%3A00');
  });
});

describe('filterPlaces', () => {
  it('filters by search text across name, description, and tags case-insensitively', () => {
    const places: FilterablePlace[] = [
      { ...mockPlaces[0]!, tags: ['hostel', 'midnight-snack'] },
      { ...mockPlaces[1]!, tags: ['roadside', 'tea'] },
    ];

    expect(filterPlaces(places, { ...DEFAULT_FILTERS, q: 'MIDNIGHT-SNACK' })).toHaveLength(1);
    expect(filterPlaces(places, { ...DEFAULT_FILTERS, q: 'roadside tea stall' })).toHaveLength(1);
    expect(filterPlaces(places, { ...DEFAULT_FILTERS, q: 'nescafe' })).toHaveLength(1);
  });

  it('filters by category, maxPrice, and minRating', () => {
    const ratedPlaces: FilterablePlace[] = [
      { ...mockPlaces[0]!, rating: 4.5 }, // food, min item 30, avg 140
      { ...mockPlaces[1]!, rating: 3.2 }, // food, min item 15, avg 60
      { ...mockPlaces[4]!, rating: 4.8 }, // study, avg 0
    ];

    expect(
      filterPlaces(ratedPlaces, { ...DEFAULT_FILTERS, category: 'food', maxPrice: 50 }),
    ).toHaveLength(2);
    expect(
      filterPlaces(ratedPlaces, { ...DEFAULT_FILTERS, minRating: 4 }),
    ).toHaveLength(2);
    expect(
      filterPlaces(ratedPlaces, { ...DEFAULT_FILTERS, category: 'food', minRating: 4 }),
    ).toHaveLength(1);
  });

  it('uses isOpenAt() with explicit IST (+05:30) for Open at 3 AM overnight spots', () => {
    // Wednesday 12:00 IST
    const wedNoonIst = new Date('2026-06-17T06:30:00.000Z');
    const openAt3am = filterPlaces(mockPlaces, { ...DEFAULT_FILTERS, time: '03:00' }, wedNoonIst);
    const slugs = openAt3am.map((p) => p.slug);

    expect(slugs).toContain('bh1-nescafe-night-canteen');
    expect(slugs).toContain('iiita-health-centre');
    expect(slugs).not.toContain('jhalwa-chauraha-chai-corner');
    expect(slugs).not.toContain('admin-lecture-hall-complex');
  });
});

describe('usePlaceFilters', () => {
  it('syncs filter changes to URL using history.replaceState without pushState', () => {
    const replaceSpy = vi.spyOn(window.history, 'replaceState');
    const pushSpy = vi.spyOn(window.history, 'pushState');

    const { result } = renderHook(() => usePlaceFilters(mockPlaces));

    act(() => {
      result.current.setFilter('q', 'chai');
      result.current.setFilter('category', 'food');
      result.current.setFilter('maxPrice', 150);
    });

    expect(window.location.search).toBe('?q=chai&category=food&maxPrice=150');
    expect(replaceSpy).toHaveBeenCalled();
    expect(pushSpy).not.toHaveBeenCalled();

    act(() => {
      result.current.clearFilters();
    });

    expect(window.location.search).toBe('');
    expect(result.current.hasActiveFilters).toBe(false);
  });
});
