import { createPlaceSchema } from '@campusquest/shared';
import { describe, expect, it } from 'vitest';
import { formatPriceRange, formatTime, getPlaceStatus, mockPlaces } from './mockPlaces';

function bySlug(slug: string) {
  const place = mockPlaces.find((entry) => entry.slug === slug);
  if (!place) throw new Error(`Missing place: ${slug}`);
  return place;
}

describe('formatTime', () => {
  it.each([
    ['00:05', '12:05 AM'],
    ['11:59', '11:59 AM'],
    ['12:00', '12:00 PM'],
    ['13:01', '1:01 PM'],
    ['23:59', '11:59 PM'],
  ])('formats %s as %s', (time, expected) => {
    expect(formatTime(time)).toBe(expected);
  });

  it.each([null, undefined, '', '9:15', '24:00', '12:60', '12:34pm'])(
    'does not invent a clock time for %s',
    (time) => expect(formatTime(time)).toBe('—'),
  );
});

describe('formatPriceRange', () => {
  it.each([
    { prices: [95, 60, 15], label: '₹15–₹95' },
    { prices: [40, 40], label: '₹40' },
    { prices: [0, 0], label: '₹0' },
    { prices: [70, 0, 25], label: '₹0–₹70' },
    { prices: [NaN, -1, 45, Infinity, 1.5], label: '₹45' },
    { prices: [NaN, -1], label: '₹180 for two' },
  ])('formats $prices as $label', ({ prices, label }) => {
    const items = prices.map((priceInr) => ({ priceInr }));
    expect(formatPriceRange({ items, avgCostForTwo: 180 })).toBe(label);
  });

  it('distinguishes missing prices from an explicit zero', () => {
    const items = [{}, { priceInr: null }];
    expect(formatPriceRange({ items })).toBe('Price unlisted');
    expect(formatPriceRange({ avgCostForTwo: 95 })).toBe('₹95 for two');
    expect(formatPriceRange({ items, avgCostForTwo: NaN })).toBe('Price unlisted');
    expect(formatPriceRange({ items, avgCostForTwo: -1 })).toBe('Price unlisted');
    expect(formatPriceRange({ items, avgCostForTwo: 0 })).toBe('Free');
  });
});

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
