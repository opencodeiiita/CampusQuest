import { createPlaceSchema } from '@campusquest/shared';
import { describe, expect, it } from 'vitest';
import {
  days,
  formatPriceRange,
  formatTime,
  getPlaceStatus,
  mockPlaces,
  sampleTimeLabel,
  type Place,
} from './mockPlaces';

function bySlug(slug: string) {
  const place = mockPlaces.find((entry) => entry.slug === slug);
  if (!place) throw new Error(`Missing place: ${slug}`);
  return place;
}

describe('mock places', () => {
  it('provides seven unique places that satisfy the shared schema', () => {
    expect(mockPlaces).toHaveLength(7);
    expect(new Set(mockPlaces.map((place) => place.slug)).size).toBe(7);
    for (const place of mockPlaces) createPlaceSchema.parse(place);
  });

  it('shows menu prices or falls back to the cost for two', () => {
    const cafe = bySlug('bh1-nescafe-night-canteen');
    expect(formatPriceRange(cafe)).toBe('₹30–₹50');
    expect(formatPriceRange({ ...cafe, items: cafe.items.slice(0, 1) })).toBe('₹45');
    expect(formatPriceRange({ ...cafe, items: [] })).toBe('₹140 for two');
    expect(formatPriceRange(bySlug('iiita-central-library-night-room'))).toBe('Free');
  });

  it('handles zero-priced, equal, reversed, and invalid price ranges safely', () => {
    const cafe = bySlug('bh1-nescafe-night-canteen');
    const makeItem = (priceInr: number, id = 'item') => ({
      id,
      name: 'Item',
      priceInr,
      category: 'snacks' as const,
      isVeg: true,
      isPopular: false,
    });

    expect(formatPriceRange({ ...cafe, items: [makeItem(0, 'a')] })).toBe('₹0');
    expect(formatPriceRange({ ...cafe, items: [makeItem(0, 'a'), makeItem(35, 'b')] })).toBe(
      '₹0–₹35',
    );
    expect(formatPriceRange({ ...cafe, items: [makeItem(60, 'a'), makeItem(60, 'b')] })).toBe(
      '₹60',
    );
    expect(formatPriceRange({ ...cafe, items: [makeItem(120, 'a'), makeItem(40, 'b')] })).toBe(
      '₹40–₹120',
    );

    // Ignores invalid/negative item prices and falls back when none are valid
    expect(
      formatPriceRange({
        ...cafe,
        items: [makeItem(Number.NaN, 'bad'), makeItem(-10, 'neg'), makeItem(50, 'ok')],
      }),
    ).toBe('₹50');
    expect(
      formatPriceRange({
        ...cafe,
        items: [makeItem(Number.NaN, 'bad')],
        avgCostForTwo: 100,
      }),
    ).toBe('₹100 for two');
    expect(
      formatPriceRange({
        ...cafe,
        items: [],
        avgCostForTwo: Number.NaN,
      } as Place),
    ).toBe('Price unlisted');
  });

  it('formats 24-hour times to 12-hour strings and rejects invalid values', () => {
    expect(formatTime('00:00')).toBe('12:00 AM');
    expect(formatTime('09:05')).toBe('9:05 AM');
    expect(formatTime('12:00')).toBe('12:00 PM');
    expect(formatTime('21:30')).toBe('9:30 PM');
    expect(formatTime('23:59')).toBe('11:59 PM');

    expect(formatTime('')).toBe('');
    expect(formatTime('9:00')).toBe('');
    expect(formatTime('24:00')).toBe('');
    expect(formatTime('12:60')).toBe('');
    expect(formatTime('invalid')).toBe('');

    expect(days).toHaveLength(7);
    expect(sampleTimeLabel).toContain('9:30 PM IST');
  });

  it('includes opening time and excludes closing time', () => {
    const chai = bySlug('jhalwa-chauraha-chai-corner');
    expect(getPlaceStatus(chai, { day: 1, time: '06:30' })).toBe('Open');
    expect(getPlaceStatus(chai, { day: 1, time: '22:00' })).toBe('Closed');
  });

  it('carries Friday hours into Saturday even without a Saturday row', () => {
    const library = bySlug('iiita-central-library-night-room');
    expect(getPlaceStatus(library, { day: 6, time: '01:59' })).toBe('Open');
    expect(getPlaceStatus(library, { day: 6, time: '02:00' })).toBe('Hours unlisted');
  });

  it('distinguishes missing hours from a full day', () => {
    const centre = bySlug('iiita-health-centre');
    expect(getPlaceStatus(centre, { day: 0, time: '23:59' })).toBe('Open');
    expect(getPlaceStatus(centre, { day: 1, time: '00:00' })).toBe('Hours unlisted');
  });
});
