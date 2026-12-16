import { describe, expect, it } from 'vitest';
import { getPlacePriceRange, mockPlaces } from './mockPlaces';

describe('mockPlaces', () => {
  it('includes all seven places from the Prisma seed', () => {
    expect(mockPlaces).toHaveLength(7);
    expect(mockPlaces.map((place) => place.slug)).toEqual([
      'bh1-nescafe-night-canteen',
      'jhalwa-chauraha-chai-corner',
      'saraswati-gate-medical-store',
      'iiita-central-library-night-room',
      'muktaangan-open-air-theatre',
      'admin-lecture-hall-complex',
      'iiita-health-centre',
    ]);
  });

  it('keeps the seeded menu item prices for BH-1 and Jhalwa', () => {
    const bh1 = mockPlaces.find((place) => place.slug === 'bh1-nescafe-night-canteen');
    const jhalwa = mockPlaces.find((place) => place.slug === 'jhalwa-chauraha-chai-corner');

    expect(bh1?.items.map((item) => item.priceInr)).toEqual([45, 50, 30]);
    expect(jhalwa?.items.map((item) => item.priceInr)).toEqual([15, 24]);
  });

  it('derives the range from available menu items only', () => {
    const place = mockPlaces[0];
    expect(place).toBeDefined();
    if (!place) throw new Error('Expected the BH-1 seed place to exist');
    expect(getPlacePriceRange(place)).toEqual({ min: 30, max: 50 });
  });

  it('falls back to average cost for places without menu items', () => {
    const pharmacy = mockPlaces.find((place) => place.slug === 'saraswati-gate-medical-store');
    const library = mockPlaces.find((place) => place.slug === 'iiita-central-library-night-room');

    expect(pharmacy).toBeDefined();
    expect(library).toBeDefined();
    if (!pharmacy || !library) throw new Error('Expected pharmacy and library seed places to exist');

    expect(getPlacePriceRange({ ...pharmacy, items: [] })).toEqual({ min: 100, max: 100 });
    expect(getPlacePriceRange(library)).toBeNull();
  });

  it('preserves overnight hours and day-of-week values from the seed', () => {
    const bh1 = mockPlaces.find((place) => place.slug === 'bh1-nescafe-night-canteen');
    const library = mockPlaces.find((place) => place.slug === 'iiita-central-library-night-room');

    expect(bh1?.hours).toHaveLength(7);
    expect(bh1?.hours.every((hour) => hour.crossesMidnight)).toBe(true);
    expect(library?.hours.map((hour) => hour.dayOfWeek)).toEqual([1, 2, 3, 4, 5]);
  });
});
