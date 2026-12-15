import { describe, expect, it } from 'vitest';
import { formatPriceRange, isOpenAt, mockPlaces, type Place } from './mockPlaces';

const place = (overrides: Partial<Place>): Place => ({
  slug: 'test',
  name: 'Test',
  description: null,
  category: 'food',
  zone: 'Jhalwa',
  latitude: 0,
  longitude: 0,
  address: null,
  avgCostForTwo: null,
  isLateNight: false,
  hours: [],
  items: [],
  ...overrides,
});

// 16 December 2026 is a Wednesday (dayOfWeek 3).
const wednesdayAt = (time: string) => new Date(`2026-12-16T${time}:00`);

describe('mockPlaces', () => {
  it('mirrors every place in the API seed with unique slugs', () => {
    expect(mockPlaces).toHaveLength(7);
    expect(new Set(mockPlaces.map((p) => p.slug)).size).toBe(7);
  });
});

describe('formatPriceRange', () => {
  it('shows the cheapest and dearest menu items', () => {
    const bh1 = mockPlaces.find((p) => p.slug === 'bh1-nescafe-night-canteen')!;
    expect(formatPriceRange(bh1)).toBe('Rs. 30 - Rs. 50');
  });

  it('shows one price when every item costs the same', () => {
    const items = [
      { id: 'a', name: 'Chai', priceInr: 15, category: null, isVeg: true, isPopular: false },
      { id: 'b', name: 'Tea', priceInr: 15, category: null, isVeg: true, isPopular: false },
    ];
    expect(formatPriceRange(place({ items }))).toBe('Rs. 15');
  });

  it('falls back to cost for two, then Free', () => {
    expect(formatPriceRange(place({ avgCostForTwo: 120 }))).toBe('Rs. 120 for two');
    expect(formatPriceRange(place({}))).toBe('Free');
  });
});

describe('isOpenAt', () => {
  const daytime = place({
    hours: [{ dayOfWeek: 3, openTime: '09:00', closeTime: '21:00', crossesMidnight: false }],
  });
  const lateNight = place({
    hours: [{ dayOfWeek: 2, openTime: '18:00', closeTime: '03:30', crossesMidnight: true }],
  });

  it('is open inside normal hours and closed at the closing minute', () => {
    expect(isOpenAt(daytime, wednesdayAt('08:59'))).toBe(false);
    expect(isOpenAt(daytime, wednesdayAt('09:00'))).toBe(true);
    expect(isOpenAt(daytime, wednesdayAt('21:00'))).toBe(false);
  });

  it("counts yesterday's late-night row until it closes after midnight", () => {
    expect(isOpenAt(lateNight, wednesdayAt('02:00'))).toBe(true);
    expect(isOpenAt(lateNight, wednesdayAt('03:30'))).toBe(false);
  });

  it('is closed on days with no row and on rows marked closed', () => {
    const closedRow = place({
      hours: [
        {
          dayOfWeek: 3,
          openTime: '09:00',
          closeTime: '21:00',
          crossesMidnight: false,
          isClosed: true,
        },
      ],
    });
    expect(isOpenAt(place({}), wednesdayAt('12:00'))).toBe(false);
    expect(isOpenAt(closedRow, wednesdayAt('12:00'))).toBe(false);
  });
});
