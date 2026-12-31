// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { mockPlaces } from '../../lib/mockPlaces';
import {
  DEFAULT_PLACE_FILTERS,
  buildIstDateForTime,
  filterPlaces,
  hasActiveFilters,
  parseFiltersFromSearch,
  serializeFiltersToSearch,
  usePlaceFilters,
  type FilterablePlace,
} from './usePlaceFilters';

const ratedPlaces: FilterablePlace[] = mockPlaces.map((place, index) => ({
  ...place,
  rating: index === 0 ? 4.6 : index === 1 ? 3.4 : 2.5,
  tags: index === 0 ? ['late-night', 'maggi'] : ['chai'],
}));

describe('usePlaceFilters pure helpers', () => {
  it('parses valid query params and ignores malformed values', () => {
    const parsed = parseFiltersFromSearch(
      '?q=chai&category=food&maxPrice=150&minRating=4&time=03:00',
    );
    expect(parsed).toEqual({
      query: 'chai',
      category: 'food',
      maxPrice: 150,
      minRating: 4,
      time: '03:00',
    });

    const malformed = parseFiltersFromSearch(
      '?category=unknown&maxPrice=-20&minRating=99&time=25:99',
    );
    expect(malformed).toEqual(DEFAULT_PLACE_FILTERS);
  });

  it('serializes only active filters to query string and preserves unrelated params', () => {
    expect(serializeFiltersToSearch(DEFAULT_PLACE_FILTERS)).toBe('');
    expect(
      serializeFiltersToSearch(
        {
          query: '  maggi ',
          category: 'food',
          maxPrice: 50,
          minRating: 4,
          time: '03:00',
        },
        '?foo=bar&q=old',
      ),
    ).toBe('?foo=bar&q=maggi&category=food&maxPrice=50&minRating=4&time=03%3A00');
  });

  it('builds explicit +05:30 IST timestamps for custom times', () => {
    // 2026-12-31T20:00:00Z is 2027-01-01 01:30 IST
    const utcEvening = new Date('2026-12-31T20:00:00.000Z');
    const threeAmIst = buildIstDateForTime('03:00', utcEvening);
    // 03:00 IST on 2027-01-01 is 2026-12-31T21:30:00.000Z
    expect(threeAmIst.toISOString()).toBe('2026-12-31T21:30:00.000Z');
  });

  it('filters by "Open at 3 AM" via isOpenAt() in IST', () => {
    const refDate = new Date('2026-12-31T12:00:00.000Z');
    const openAt3Am = filterPlaces(
      mockPlaces,
      { ...DEFAULT_PLACE_FILTERS, time: '03:00' },
      refDate,
    );

    const slugs = openAt3Am.map((p) => p.slug);
    expect(slugs).toContain('bh1-nescafe-night-canteen');
    expect(slugs).not.toContain('jhalwa-chauraha-chai-corner');
    expect(slugs).not.toContain('saraswati-gate-medical-store');
  });

  it('applies combined search, category, budget, rating, and time filters', () => {
    const refDate = new Date('2026-12-31T12:00:00.000Z');
    const matches = filterPlaces(
      ratedPlaces,
      {
        query: 'late-night',
        category: 'food',
        maxPrice: 50,
        minRating: 4,
        time: '03:00',
      },
      refDate,
    );

    expect(matches).toHaveLength(1);
    expect(matches[0]?.slug).toBe('bh1-nescafe-night-canteen');
  });

  it('reports active filter state accurately', () => {
    expect(hasActiveFilters(DEFAULT_PLACE_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_PLACE_FILTERS, minRating: 3 })).toBe(true);
  });
});

describe('usePlaceFilters hook & URL/tab sync', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/eats');
  });

  it('hydrates from URL query params and syncs updates with replaceState', () => {
    window.history.replaceState(null, '', '/eats?category=food&time=03%3A00');
    const { result } = renderHook(() => usePlaceFilters());

    expect(result.current.filters.category).toBe('food');
    expect(result.current.filters.time).toBe('03:00');
    expect(result.current.isFiltered).toBe(true);

    act(() => {
      result.current.setMaxPrice(50);
    });
    expect(window.location.search).toBe('?category=food&maxPrice=50&time=03%3A00');

    act(() => {
      result.current.clearFilters();
    });
    expect(result.current.isFiltered).toBe(false);
    expect(window.location.search).toBe('');
  });

  it('keeps active filters intact when switching between /eats and /map', () => {
    window.history.replaceState(null, '', '/eats?q=chai&time=03%3A00');
    const eatsHook = renderHook(() => usePlaceFilters());
    expect(eatsHook.result.current.filters.query).toBe('chai');
    expect(eatsHook.result.current.filters.time).toBe('03:00');

    // Simulate tab switch preserving query string
    window.history.pushState(null, '', `/map${window.location.search}`);
    const mapHook = renderHook(() => usePlaceFilters());
    expect(mapHook.result.current.filters.query).toBe('chai');
    expect(mapHook.result.current.filters.time).toBe('03:00');
  });
});
