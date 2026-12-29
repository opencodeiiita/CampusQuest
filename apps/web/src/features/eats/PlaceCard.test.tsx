// @vitest-environment jsdom

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mockPlaces } from '../../lib/mockPlaces';
import { PlaceBadges } from './PlaceCard';

describe('PlaceBadges', () => {
  it('renders the place category and current sample status', () => {
    render(<PlaceBadges place={mockPlaces[0]} />);

    expect(screen.getByText('food')).toBeTruthy();
    expect(screen.getByText('Open')).toBeTruthy();
  });

  it('renders an unlisted-hours status when no hours are available', () => {
    const place = {
      ...mockPlaces[0],
      hours: [],
    };

    render(<PlaceBadges place={place} />);

    expect(screen.getByText('food')).toBeTruthy();
    expect(screen.getByText('Hours unlisted')).toBeTruthy();
  });

  it('renders the category for a different place type', () => {
    render(<PlaceBadges place={mockPlaces[4]} />);

    expect(screen.getByText('study')).toBeTruthy();
  });
});