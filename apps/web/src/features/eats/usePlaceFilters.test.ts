import { describe, expect, it } from 'vitest';
import { mockPlaces } from '../../lib/mockPlaces';
import {
  emptyFilters,
  filterPlaces,
  hasActiveFilters,
  parseFilters,
  serializeFilters,
  toIstTimestamp,
} from './usePlaceFilters';

// Sunday 21:30 UTC == Monday 03:00 IST
const monday3amIst = new Date('2026-12-27T21:30:00Z');
// Friday 21:30 UTC == Saturday 03:00 IST (Muktaangan is open all day Saturday)
const saturday3amIst = new Date('2027-01-01T21:30:00Z');

const canteen = mockPlaces.find((p) => p.slug === 'bh1-nescafe-night-canteen')!;
const chai = mockPlaces.find((p) => p.slug === 'jhalwa-chauraha-chai-corner')!;
const healthCentre = mockPlaces.find((p) => p.slug === 'iiita-health-centre')!;
const muktaangan = mockPlaces.find((p) => p.slug === 'muktaangan-open-air-theatre')!;

describe('usePlaceFilters helpers', () => {
  it('combines search, category, budget, rating, and IST opening hours', () => {
    const filters = parseFilters('?q=NOODLES&category=food&maxPrice=50&minRating=4&time=03:00');
    expect(filterPlaces(mockPlaces, filters, monday3amIst)).toEqual([canteen]);

    for (const override of [{ maxPrice: '25' }, { category: 'study' }, { time: '03:30' }]) {
      expect(filterPlaces(mockPlaces, { ...filters, ...override }, monday3amIst)).toEqual([]);
    }

    expect(filterPlaces([chai], { ...emptyFilters, minRating: '4' }, monday3amIst)).toEqual([]);
  });

  it('matches search queries against name, tags, description, zone, address, and items', () => {
    for (const q of ['Nescafe', 'late-night', 'post-LAB', 'Boys Hostel', 'bun maska']) {
      expect(filterPlaces(mockPlaces, { ...emptyFilters, q }, monday3amIst)).toEqual([canteen]);
    }
    expect(filterPlaces(mockPlaces, { ...emptyFilters, q: '   ' }, monday3amIst)).toHaveLength(
      mockPlaces.length,
    );
  });

  it('falls back to avgCostForTwo when items are empty and excludes unrated places on minRating', () => {
    const place = { ...canteen, items: [], avgCostForTwo: 50, averageRating: null };
    expect(filterPlaces([place], { ...emptyFilters, maxPrice: '50' }, monday3amIst)).toEqual([
      place,
    ]);
    expect(filterPlaces([place], { ...emptyFilters, maxPrice: '25' }, monday3amIst)).toEqual([]);
    expect(filterPlaces([place], { ...emptyFilters, minRating: '3' }, monday3amIst)).toEqual([]);
  });

  it('resolves preset and custom times in explicit IST (+05:30) across UTC date boundaries', () => {
    expect(toIstTimestamp('03:00', monday3amIst)).toBe('2026-12-28T03:00:00+05:30');
    expect(toIstTimestamp('now', monday3amIst)).toBe(monday3amIst);

    // Health Centre is open 24/7; BH-1 Canteen stays open until 03:30 IST.
    const mondayOvernight = filterPlaces(
      mockPlaces,
      { ...emptyFilters, time: '03:00' },
      monday3amIst,
    );
    expect(mondayOvernight).toEqual([canteen, healthCentre]);
    expect(filterPlaces(mockPlaces, { ...emptyFilters, time: 'now' }, monday3amIst)).toEqual([
      canteen,
      healthCentre,
    ]);

    // On Saturday 03:00 IST, Muktaangan is also open.
    expect(filterPlaces(mockPlaces, { ...emptyFilters, time: '03:00' }, saturday3amIst)).toEqual([
      canteen,
      healthCentre,
      muktaangan,
    ]);

    expect(filterPlaces(mockPlaces, { ...emptyFilters, time: '06:30' }, monday3amIst)).toContain(
      chai,
    );
  });

  it('round-trips URL params, drops malformed values, and preserves unrelated keys', () => {
    const filters = {
      ...emptyFilters,
      q: 'tea & चाय',
      category: 'food',
      maxPrice: '150',
      minRating: '3',
      time: '03:00',
    };

    const query = serializeFilters(filters, 'view=list');
    expect(parseFilters(query)).toEqual(filters);
    expect(serializeFilters(emptyFilters, query)).toBe('view=list');
    expect(
      parseFilters('?category=unknown&maxPrice=-10&minRating=4x&time=24:61&view=grid'),
    ).toEqual(emptyFilters);

    expect(hasActiveFilters(emptyFilters)).toBe(false);
    expect(hasActiveFilters({ ...emptyFilters, q: '   ' })).toBe(false);
    expect(hasActiveFilters(filters)).toBe(true);
  });
});
