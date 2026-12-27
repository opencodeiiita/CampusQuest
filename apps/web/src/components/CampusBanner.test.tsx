// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import CampusBanner from './CampusBanner';

afterEach(() => {
  cleanup();
});

describe('CampusBanner', () => {
  it('renders heading, copy, and decorative sprite icon', () => {
    const { container } = render(
      <CampusBanner icon="/compass.png" title="Interactive Campus Map">
        Explore IIIT Allahabad and Jhalwa spots.
      </CampusBanner>,
    );

    expect(screen.getByRole('heading', { name: 'Interactive Campus Map' })).toBeTruthy();
    expect(screen.getByText('Explore IIIT Allahabad and Jhalwa spots.')).toBeTruthy();

    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toBe('/compass.png');
    expect(img?.getAttribute('alt')).toBe('');
  });
});
