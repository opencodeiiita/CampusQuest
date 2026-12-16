import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  buildWeeklySchedule,
  formatPlacePriceRange,
  isPlaceOpenAt,
  mockPlaces,
} from '../../lib/mockPlaces';
import EatsPage from './EatsPage';
import PlaceCard from './PlaceCard';
import PlaceDetailSheet from './PlaceDetailSheet';

describe('Eats directory & PlaceDetailSheet', () => {
  it('includes typed seed-aligned places with place_hours and place_items', () => {
    expect(mockPlaces.length).toBeGreaterThanOrEqual(8);
    const bh1 = mockPlaces.find((p) => p.slug === 'bh1-nescafe-night-canteen');
    expect(bh1).toBeDefined();
    expect(bh1?.place_hours).toHaveLength(7);
    expect(bh1?.place_items.length).toBeGreaterThanOrEqual(3);
  });

  it('computes open/closed status cleanly including crossesMidnight spans', () => {
    const bh1 = mockPlaces.find((p) => p.slug === 'bh1-nescafe-night-canteen')!;
    expect(isPlaceOpenAt(bh1, new Date(2026, 11, 16, 23, 0))).toBe(true);
    expect(isPlaceOpenAt(bh1, new Date(2026, 11, 16, 2, 15))).toBe(true);
    expect(isPlaceOpenAt(bh1, new Date(2026, 11, 16, 12, 0))).toBe(false);
  });

  it('formats price range from items and avgCostForTwo fallback', () => {
    const bh1 = mockPlaces.find((p) => p.slug === 'bh1-nescafe-night-canteen')!;
    const lib = mockPlaces.find((p) => p.slug === 'iiita-central-library-night-room')!;
    expect(formatPlacePriceRange(bh1)).toBe('Rs. 30 - Rs. 50');
    expect(formatPlacePriceRange(lib)).toBe('Free / Open Access');
  });

  it('builds a complete 7-day weekly schedule highlighting today', () => {
    const bh1 = mockPlaces.find((p) => p.slug === 'bh1-nescafe-night-canteen')!;
    const schedule = buildWeeklySchedule(bh1.place_hours, 3);
    expect(schedule).toHaveLength(7);
    expect(schedule.find((r) => r.dayOfWeek === 3)?.isToday).toBe(true);
    expect(schedule[0]?.hoursLabel).toContain('+1d');
  });

  it('renders EatsPage list and PlaceCard cleanly', () => {
    const html = renderToStaticMarkup(<EatsPage />);
    expect(html).toContain('Campus &amp; Jhalwa Eats');
    expect(html).toContain('BH-1 Nescafe &amp; Night Canteen');
    expect(html).toContain('Jhalwa Chauraha Chai');

    const cardHtml = renderToStaticMarkup(<PlaceCard place={mockPlaces[0]!} onSelect={() => {}} />);
    expect(cardHtml).toContain('Food &amp; Chai');
    expect(cardHtml).toContain('Rs. 30 - Rs. 50');
  });

  it('renders PlaceDetailSheet dialog with lore and map/game placeholder buttons', () => {
    const closedHtml = renderToStaticMarkup(<PlaceDetailSheet place={null} onClose={() => {}} />);
    expect(closedHtml).toBe('');

    const openHtml = renderToStaticMarkup(
      <PlaceDetailSheet place={mockPlaces[0]!} onClose={() => {}} />,
    );
    expect(openHtml).toContain('role="dialog"');
    expect(openHtml).toContain('Cheese Masala Maggi');
    expect(openHtml).toContain('Campus Lore');
    expect(openHtml).toContain('Add Lore');
    expect(openHtml).toContain('Add Photo');
    expect(openHtml).toContain('Show on Map');
    expect(openHtml).toContain('Visit in Game');
  });
});
