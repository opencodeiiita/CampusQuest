import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { formatPriceRange, getPlaceOpenStatus, mockPlaces } from '../../lib/mockPlaces';
import EatsPage from './EatsPage';
import PlaceDetailSheet from './PlaceDetailSheet';

describe('mockPlaces helpers', () => {
  it('calculates price range from available menu items or avgCostForTwo', () => {
    const bh1 = mockPlaces.find((p) => p.slug === 'bh1-nescafe-night-canteen');
    const library = mockPlaces.find((p) => p.slug === 'iiita-central-library-night-room');
    expect(bh1).toBeDefined();
    expect(library).toBeDefined();
    expect(formatPriceRange(bh1!)).toBe('Rs. 30 - Rs. 50');
    expect(formatPriceRange(library!)).toBe('Free entry');
  });

  it('handles IST overnight hours with crossesMidnight accurately', () => {
    const bh1 = mockPlaces.find((p) => p.slug === 'bh1-nescafe-night-canteen')!;
    // 2026-12-14 02:30 IST = 2026-12-13 21:00 UTC (early Monday IST, still open from Sunday 18:00-03:30)
    const lateNightStatus = getPlaceOpenStatus(bh1.hours, new Date('2026-12-13T21:00:00.000Z'));
    expect(lateNightStatus.isOpen).toBe(true);
    expect(lateNightStatus.detail).toContain('03:30');

    // 2026-12-14 14:00 IST = 2026-12-14 08:30 UTC (afternoon, closed until 18:00)
    const afternoonStatus = getPlaceOpenStatus(bh1.hours, new Date('2026-12-14T08:30:00.000Z'));
    expect(afternoonStatus.isOpen).toBe(false);
    expect(afternoonStatus.detail).toContain('18:00');
  });
});

describe('EatsPage and PlaceDetailSheet', () => {
  it('renders the Eats banner and all mock places', () => {
    const html = renderToStaticMarkup(<EatsPage />);
    expect(html).toContain('Campus &amp; Jhalwa Eats');
    for (const place of mockPlaces) {
      expect(html).toContain(place.name.replace(/&/g, '&amp;'));
    }
  });

  it('renders nothing when PlaceDetailSheet has no selected place', () => {
    expect(renderToStaticMarkup(<PlaceDetailSheet place={null} onClose={() => {}} />)).toBe('');
  });

  it('renders full address, daily hours, menu items, lore and actions inside PlaceDetailSheet', () => {
    const bh1 = mockPlaces.find((p) => p.slug === 'bh1-nescafe-night-canteen')!;
    const html = renderToStaticMarkup(<PlaceDetailSheet place={bh1} onClose={() => {}} />);

    expect(html).toContain('role="dialog"');
    expect(html).toContain('Near Boys Hostel 1, IIIT Allahabad');
    expect(html).toContain('Daily Hours (IST)');
    expect(html).toContain('Cheese Masala Maggi');
    expect(html).toContain('Rs. 45');
    expect(html).toContain('Campus Lore');
    expect(html).toContain('Add Lore');
    expect(html).toContain('Add Photo');
    expect(html).toContain('Show on Map');
    expect(html).toContain('Visit in Game');
  });
});
