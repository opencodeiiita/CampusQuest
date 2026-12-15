import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { mockPlaces } from '../../lib/mockPlaces';
import EatsPage from './EatsPage';
import PlaceCard from './PlaceCard';
import PlaceDetailSheet from './PlaceDetailSheet';

const bh1 = mockPlaces.find((p) => p.slug === 'bh1-nescafe-night-canteen')!;

describe('EatsPage', () => {
  it('lists food and essentials places, not study or campus spots', () => {
    const html = renderToStaticMarkup(<EatsPage />);
    expect(html).toContain('BH-1 Nescafe &amp; Night Canteen');
    expect(html).toContain('Saraswati Gate Medical &amp; Essentials');
    expect(html).not.toContain('Central Library');
    expect(html).not.toContain('Lecture Hall Complex');
  });

  it('does not render the detail sheet until a card is chosen', () => {
    expect(renderToStaticMarkup(<EatsPage />)).not.toContain('role="dialog"');
  });
});

describe('PlaceCard', () => {
  it('shows the category, price range and open state', () => {
    const html = renderToStaticMarkup(<PlaceCard place={bh1} icon="" isOpen onOpen={() => {}} />);
    expect(html).toContain('food');
    expect(html).toContain('Rs. 30 - Rs. 50');
    expect(html).toContain('Open now');
  });
});

describe('PlaceDetailSheet', () => {
  const html = renderToStaticMarkup(
    <PlaceDetailSheet place={bh1} icon="" isOpen={false} onClose={() => {}} />,
  );

  it('is a labelled modal dialog with a close button', () => {
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-label="Close details"');
  });

  it('shows address, hours, menu and the placeholder actions', () => {
    expect(html).toContain('Near Boys Hostel 1, IIIT Allahabad');
    expect(html).toContain('18:00 - 03:30 (next day)');
    expect(html).toContain('Cheese Masala Maggi');
    expect(html).toContain('Rs. 45');
    for (const label of ['Add Lore', 'Add Photo', 'Show on Map', 'Visit in Game']) {
      expect(html).toContain(label);
    }
  });
});
