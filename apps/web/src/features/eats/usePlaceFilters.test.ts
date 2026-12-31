import { describe, expect, it } from 'vitest';
import { mockPlaces } from '../../lib/mockPlaces';
import {
  buildIstTimestamp,
  countActiveFilters,
  DEFAULT_PLACE_FILTERS,
  filterPlaces,
  getPlaceMinPrice,
  getPlaceRating,
  getTimeStatusLabel,
  parseFiltersFromSearch,
  serializeFiltersToSearch,
  type FilterablePlace,
} from './usePlaceFilters';

const samplePlaces: FilterablePlace[] = [
  ...mockPlaces.map((place) => ({
    ...place,
    tags: place.isLateNight ? ['late-night', 'student-favorite'] : ['daytime'],
    averageRating:
      place.slug === 'bh1-nescafe-night-canteen'
        ? 4.6
        : place.slug === 'jhalwa-chauraha-chai-corner'
          ? 4.2
          : place.slug === 'saraswati-gate-medical-store'
            ? 3.5
            : 2.8,
  })),
  {
    name: 'Premium Campus Bistro',
    description: 'Sit-down meals and espresso bar.',
    category: 'food',
    zone: 'Jhalwa',
    avgCostForTwo: 400,
    tags: ['espresso', 'quiet-wifi'],
    averageRating: 4.8,
    hours: [{ dayOfWeek: 1, openTime: '10:00', closeTime: '22:00', crossesMidnight: false }],
    items: [
      { name: 'Pasta Alfredo', priceInr: 180, isAvailable: true },
      { name: 'Sold Out Brownie', priceInr: 40, isAvailable: false },
    ],
  },
  {
    name: 'Unlisted Spot',
    description: 'New spot awaiting menu and rating.',
    category: 'hangout',
    zone: 'Campus',
    avgCostForTwo: null,
    averageRating: null,
    hours: [],
    items: [],
  },
];

describe('filterPlaces pure filtering logic', () => {
  it('returns all places when filters are at default', () => {
    expect(filterPlaces(samplePlaces, DEFAULT_PLACE_FILTERS)).toHaveLength(samplePlaces.length);
  });

  it('matches query case-insensitively across name, description, tags, zone, and menu items', () => {
    const byName = filterPlaces(samplePlaces, { ...DEFAULT_PLACE_FILTERS, q: 'NESCAFE' });
    expect(byName.map((p) => p.name)).toEqual(['BH-1 Nescafe & Night Canteen']);

    const byTag = filterPlaces(samplePlaces, { ...DEFAULT_PLACE_FILTERS, q: 'ESPRESSO' });
    expect(byTag.map((p) => p.name)).toEqual(['Premium Campus Bistro']);

    const byDesc = filterPlaces(samplePlaces, { ...DEFAULT_PLACE_FILTERS, q: 'POST-LAB SNACKS' });
    expect(byDesc.map((p) => p.name)).toEqual(['BH-1 Nescafe & Night Canteen']);

    const byItem = filterPlaces(samplePlaces, { ...DEFAULT_PLACE_FILTERS, q: 'adrak cutting' });
    expect(byItem.map((p) => p.name)).toEqual(['Jhalwa Chauraha Chai & Samosa Corner']);
  });

  it('filters by category', () => {
    const studySpots = filterPlaces(samplePlaces, { ...DEFAULT_PLACE_FILTERS, category: 'study' });
    expect(studySpots.map((p) => p.name)).toEqual(['IIITA Central Library (Night Reading Room)']);
  });

  it('filters by maxPrice using available menu items or avgCostForTwo fallback', () => {
    expect(getPlaceMinPrice(samplePlaces[samplePlaces.length - 2]!)).toBe(180);
    expect(getPlaceMinPrice(samplePlaces[samplePlaces.length - 1]!)).toBeNull();

    const freeSpots = filterPlaces(samplePlaces, { ...DEFAULT_PLACE_FILTERS, maxPrice: 0 });
    expect(freeSpots.map((p) => p.name)).toEqual([
      'IIITA Health Centre & Ambulance Bay',
      'IIITA Central Library (Night Reading Room)',
      'Muktaangan Open Air Theatre',
      'Lecture Hall Complex (CC-1 / CC-2)',
    ]);

    const under150 = filterPlaces(samplePlaces, { ...DEFAULT_PLACE_FILTERS, maxPrice: 150 });
    expect(under150.some((p) => p.name === 'BH-1 Nescafe & Night Canteen')).toBe(true);
    expect(under150.some((p) => p.name === 'Premium Campus Bistro')).toBe(false);
    expect(under150.some((p) => p.name === 'Unlisted Spot')).toBe(false);
  });

  it('filters by minimum rating and excludes unrated places when active', () => {
    expect(getPlaceRating({ averageRating: 4.3 })).toBe(4.3);
    expect(getPlaceRating({ rating: 3.9 })).toBe(3.9);
    expect(getPlaceRating({ averageRating: null })).toBeNull();

    const threePlus = filterPlaces(samplePlaces, { ...DEFAULT_PLACE_FILTERS, minRating: 3 });
    expect(threePlus.map((p) => p.name)).toEqual([
      'BH-1 Nescafe & Night Canteen',
      'Jhalwa Chauraha Chai & Samosa Corner',
      'Saraswati Gate Medical & Essentials',
      'Premium Campus Bistro',
    ]);

    const fourPlus = filterPlaces(samplePlaces, { ...DEFAULT_PLACE_FILTERS, minRating: 4 });
    expect(fourPlus.map((p) => p.name)).toEqual([
      'BH-1 Nescafe & Night Canteen',
      'Jhalwa Chauraha Chai & Samosa Corner',
      'Premium Campus Bistro',
    ]);
  });

  it('combines search, category, maxPrice, minRating, and IST time filters together', () => {
    // Monday 21:30 IST (2026-12-28T16:00:00Z)
    const mondayEveningUtc = new Date('2026-12-28T16:00:00.000Z');
    const combined = filterPlaces(
      samplePlaces,
      {
        q: 'chai',
        category: 'food',
        maxPrice: 50,
        minRating: 4,
        time: '21:30',
      },
      mondayEveningUtc,
    );
    expect(combined.map((p) => p.name)).toEqual(['Jhalwa Chauraha Chai & Samosa Corner']);
  });
});

describe('IST timestamp construction & isOpenAt() time filtering', () => {
  it('constructs 03:00 in explicit IST (+05:30) regardless of UTC day rollover', () => {
    // 2026-12-31T20:00:00Z is already 2027-01-01 01:30 IST!
    const lateUtc = new Date('2026-12-31T20:00:00.000Z');
    const target = buildIstTimestamp('03:00', lateUtc);
    expect(target.toISOString()).toBe('2026-12-31T21:30:00.000Z'); // 2027-01-01T03:00:00+05:30

    // 2026-12-31T10:00:00Z is 2026-12-31 15:30 IST.
    const afternoonUtc = new Date('2026-12-31T10:00:00.000Z');
    const sameDayTarget = buildIstTimestamp('03:00', afternoonUtc);
    expect(sameDayTarget.toISOString()).toBe('2026-12-30T21:30:00.000Z'); // 2026-12-31T03:00:00+05:30
  });

  it('narrows mockPlaces to overnight spots when filtering Open at 3 AM via isOpenAt()', () => {
    // Wednesday 2026-12-30T10:00:00Z -> Wednesday Dec 30 IST.
    const wednesdayRef = new Date('2026-12-30T10:00:00.000Z');
    const openAt3Am = filterPlaces(
      mockPlaces,
      { ...DEFAULT_PLACE_FILTERS, time: '03:00' },
      wednesdayRef,
    );

    expect(openAt3Am.map((p) => p.slug)).toEqual([
      'bh1-nescafe-night-canteen',
      'iiita-health-centre',
    ]);
  });

  it('evaluates Open Now against the provided reference instant in IST', () => {
    // Monday 2026-12-28T03:30:00Z = Monday 09:00 IST
    const monday9AmIst = new Date('2026-12-28T03:30:00.000Z');
    const openNow = filterPlaces(
      mockPlaces,
      { ...DEFAULT_PLACE_FILTERS, time: 'now' },
      monday9AmIst,
    );

    expect(openNow.map((p) => p.slug)).toEqual([
      'jhalwa-chauraha-chai-corner',
      'saraswati-gate-medical-store',
      'iiita-health-centre',
      'iiita-central-library-night-room',
      'admin-lecture-hall-complex',
    ]);
  });

  it('formats time status labels cleanly', () => {
    expect(getTimeStatusLabel('any')).toBeNull();
    expect(getTimeStatusLabel('now')).toBe('Open now · IST');
    expect(getTimeStatusLabel('03:00')).toBe('Open at 3:00 AM IST');
    expect(getTimeStatusLabel('21:30')).toBe('Open at 9:30 PM IST');
  });
});

describe('URL query param serialization & malformed param handling', () => {
  it('round-trips valid filter values cleanly', () => {
    const filters = {
      q: 'chai',
      category: 'food' as const,
      maxPrice: 150,
      minRating: 4,
      time: '03:00',
    };
    const search = serializeFiltersToSearch(filters);
    expect(parseFiltersFromSearch(search)).toEqual(filters);
    expect(countActiveFilters(filters)).toBe(5);
  });

  it('serializes default filters to an empty string', () => {
    expect(serializeFiltersToSearch(DEFAULT_PLACE_FILTERS)).toBe('');
    expect(countActiveFilters(DEFAULT_PLACE_FILTERS)).toBe(0);
  });

  it('safely ignores malformed, negative, or out-of-range query parameters', () => {
    const malformed =
      '?q=%20%20&category=spaceship&maxPrice=-50&minRating=99&time=25:99&extra=%E0%A4%A';
    expect(parseFiltersFromSearch(malformed)).toEqual(DEFAULT_PLACE_FILTERS);

    expect(parseFiltersFromSearch('?maxPrice=abc&minRating=0&time=bad')).toEqual(
      DEFAULT_PLACE_FILTERS,
    );
    expect(parseFiltersFromSearch('?maxPrice=Infinity&minRating=NaN')).toEqual(
      DEFAULT_PLACE_FILTERS,
    );
    expect(parseFiltersFromSearch('?category=FOOD&time=NOW&maxPrice=0&minRating=3')).toEqual({
      q: '',
      category: 'food',
      maxPrice: 0,
      minRating: 3,
      time: 'now',
    });
  });
});
