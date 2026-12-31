import { describe, expect, it } from 'vitest';
import { mockPlaces } from '../../lib/mockPlaces';
import { emptyFilters, filterPlaces, parseFilters, serializeFilters } from './usePlaceFilters';

const monday = new Date('2026-12-27T21:30:00Z'); // Monday 03:00 IST
const canteen = mockPlaces[0]!;
const chai = mockPlaces[1]!;

describe('place filters', () => {
  it('combines search, category, affordable menu items, rating and opening hours', () => {
    const filters = parseFilters('?q=NOODLES&category=food&maxPrice=50&minRating=4&time=03:00');
    expect(filterPlaces(mockPlaces, filters, monday)).toEqual([canteen]);
    for (const change of [{ maxPrice: '25' }, { category: 'study' }, { time: '03:30' }]) {
      expect(filterPlaces(mockPlaces, { ...filters, ...change }, monday)).toEqual([]);
    }
    expect(filterPlaces([chai], { ...emptyFilters, minRating: '4' }, monday)).toEqual([]);
  });

  it('searches descriptions, names, menu items and areas', () => {
    for (const q of ['post-LAB', 'Nescafe', 'bun maska', 'Boys Hostel']) {
      expect(filterPlaces(mockPlaces, { ...emptyFilters, q }, monday)).toEqual([canteen]);
    }
  });

  it('falls back to cost for two and excludes unrated places when a rating is requested', () => {
    const place = { ...canteen, items: [], avgCostForTwo: 50, averageRating: null };
    expect(filterPlaces([place], { ...emptyFilters, maxPrice: '50' }, monday)).toEqual([place]);
    expect(filterPlaces([place], { ...emptyFilters, maxPrice: '25' }, monday)).toEqual([]);
    expect(filterPlaces([place], { ...emptyFilters, minRating: '3' }, monday)).toEqual([]);
  });

  it('uses the IST calendar day and previous night across a UTC date boundary', () => {
    for (const time of ['03:00', 'now']) {
      const open = filterPlaces(mockPlaces, { ...emptyFilters, time }, monday);
      expect(open.map((place) => place.slug)).toEqual([canteen.slug, 'iiita-health-centre']);
    }
    expect(filterPlaces(mockPlaces, { ...emptyFilters, time: '06:30' }, monday)).toContain(chai);
  });

  it('round trips filters, rejects malformed values and clears only filter keys', () => {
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
    expect(parseFilters('?category=none&maxPrice=-2&minRating=4x&time=24:61')).toEqual(
      emptyFilters,
    );
  });
});
