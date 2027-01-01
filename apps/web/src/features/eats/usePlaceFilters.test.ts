import { describe, expect, it } from 'vitest';
import { mockPlaces } from '../../lib/mockPlaces';
import { filterPlaces, parseFilters, serializeFilters } from './usePlaceFilters';

// Sunday UTC, but already Monday 01:00 in Prayagraj.
const now = new Date('2026-12-27T19:30:00Z');
const canteen = mockPlaces.find((p) => p.slug === 'bh1-nescafe-night-canteen')!;

function matches(query: string, places = mockPlaces) {
  return filterPlaces(places, parseFilters(query), now).results;
}

describe('shared place filters', () => {
  it('searches descriptions, tags, items and areas without case or whitespace sensitivity', () => {
    for (const q of ['  PoSt-LaB ', 'midnight snacks', 'Bun Maska', 'boys hostel']) {
      expect(matches(`?q=${q}`)).toEqual([canteen]);
    }
  });

  it('requires every active filter to match the same place', () => {
    const query = '?category=food&minRating=4&maxPrice=50&time=03:00';
    expect(matches(query)).toEqual([canteen]);
    expect(matches(query + '&q=chai')).toEqual([]);
    expect(matches('?category=food&maxPrice=25&minRating=4')).toEqual([]);
    expect(matches('?minRating=3', [{ ...canteen, averageRating: null }])).toEqual([]);
    expect(matches('?minRating=4', [{ ...canteen, averageRating: 4 }])).toHaveLength(1);
  });

  it('uses available menu prices, then cost for two, including free places', () => {
    const shop = { ...canteen, items: [], avgCostForTwo: 50 };
    expect(matches('?maxPrice=50', [shop])).toEqual([shop]);
    expect(matches('?maxPrice=25', [shop])).toEqual([]);
    expect(matches('?maxPrice=25', [{ ...shop, avgCostForTwo: 0 }])).toHaveLength(1);
    const items = [{ ...canteen.items[0]!, priceInr: 25, isAvailable: false }];
    expect(matches('?maxPrice=25', [{ ...shop, items }])).toEqual([]);
  });

  it('uses the IST date and real hours at 3 AM, not the late-night flag', () => {
    const { results, at } = filterPlaces(mockPlaces, parseFilters('?time=03:00'), now);
    expect(at?.toISOString()).toBe('2026-12-27T21:30:00.000Z');
    expect(results.map((p) => p.slug)).toEqual([canteen.slug, 'iiita-health-centre']);
    expect(matches('?time=03:29', [canteen])).toHaveLength(1);
    expect(matches('?time=03:30', [canteen])).toHaveLength(0);
  });

  it('checks Open Now at the supplied instant and custom times on the campus weekday', () => {
    const monday = { ...canteen, hours: [{ dayOfWeek: 1, openTime: '01:00', closeTime: '02:00' }] };
    expect(matches('?time=now', [monday])).toEqual([monday]);
    expect(matches('?time=01:15', [monday])).toEqual([monday]);
    expect(matches('?time=02:00', [monday])).toEqual([]);
  });
});

describe('place filter URLs', () => {
  it('round trips special characters and every selection, omitting defaults on clear', () => {
    const filters = parseFilters(
      '?q=Tea+%26+toast&category=food&maxPrice=150&minRating=3&time=03:00',
    );
    expect(filters.q).toBe('Tea & toast');
    const search = serializeFilters(filters, '?other=1');
    expect(parseFilters(search)).toEqual(filters);
    expect(serializeFilters(parseFilters(''), search)).toBe('?other=1');
    expect(serializeFilters(parseFilters(''))).toBe('');
  });

  it.each(['24:00', '3:00', '12:60', '%E0%A4%A', 'then'])(
    'ignores malformed values including time=%s',
    (time) => {
      expect(parseFilters(`?category=all&maxPrice=-1&minRating=4junk&q=%FF&time=${time}`)).toEqual(
        parseFilters(''),
      );
      expect(parseFilters(`?time=${time}&q=chai`).q).toBe('chai');
    },
  );
});
