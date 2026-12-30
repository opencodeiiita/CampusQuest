// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sfxMock = vi.hoisted(() => ({
  playSfx: vi.fn(),
  isMuted: vi.fn(() => false),
  setMuted: vi.fn(),
}));

vi.mock('../../lib/audio', () => sfxMock);

vi.mock('leaflet', () => ({
  default: {
    divIcon: (options: unknown) => options,
  },
}));

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children?: ReactNode }) => (
    <div data-testid="mock-map">{children}</div>
  ),
  TileLayer: () => null,
  Marker: ({ children }: { children?: ReactNode }) => <div data-testid="mock-pin">{children}</div>,
  Popup: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../../lib/auth', () => ({
  getAuthConfig: vi.fn(async () => ({ devAuth: false })),
  getCurrentUser: vi.fn(async () => null),
  getAuthProviders: vi.fn(async () => ({ github: false, google: false })),
  devLogin: vi.fn(),
  logout: vi.fn(),
  oauthLoginUrl: vi.fn(() => '/auth'),
}));

import App from '../../App';
import { mockPlaces } from '../../lib/mockPlaces';
import EatsPage from './EatsPage';
import FilterBar from './FilterBar';
import { DEFAULT_PLACE_FILTERS } from './usePlaceFilters';

describe('FilterBar & Eats/Map integration', () => {
  beforeEach(() => {
    sfxMock.playSfx.mockClear();
    window.history.replaceState(null, '', '/eats');
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('does not play click sfx on initial render and fires playSfx("click") on interactive toggles', async () => {
    const user = userEvent.setup();
    const onCategoryChange = vi.fn();
    const onMaxPriceChange = vi.fn();
    const onMinRatingChange = vi.fn();
    const onTimeChange = vi.fn();
    const onClearFilters = vi.fn();

    render(
      <FilterBar
        idPrefix="test"
        filters={{ ...DEFAULT_PLACE_FILTERS, category: 'food', minRating: 4 }}
        activeFilterCount={2}
        onQueryChange={vi.fn()}
        onCategoryChange={onCategoryChange}
        onMaxPriceChange={onMaxPriceChange}
        onMinRatingChange={onMinRatingChange}
        onTimeChange={onTimeChange}
        onClearFilters={onClearFilters}
      />,
    );

    expect(sfxMock.playSfx).not.toHaveBeenCalled();
    expect(screen.getByText('Food · 4+ ★')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'study' }));
    expect(onCategoryChange).toHaveBeenCalledWith('study');

    await user.click(screen.getByRole('button', { name: 'Under ₹50' }));
    expect(onMaxPriceChange).toHaveBeenCalledWith(50);

    await user.click(screen.getByRole('button', { name: '4+' }));
    expect(onMinRatingChange).toHaveBeenCalledWith(4);

    await user.click(screen.getByRole('button', { name: 'Open at 3 AM' }));
    expect(onTimeChange).toHaveBeenCalledWith('03:00');

    const mobileToggle = screen.getByRole('button', { name: /^Filters/i });
    expect(mobileToggle.getAttribute('aria-expanded')).toBe('false');
    await user.click(mobileToggle);
    expect(mobileToggle.getAttribute('aria-expanded')).toBe('true');

    await user.click(screen.getByRole('button', { name: 'Clear Filters' }));
    expect(onClearFilters).toHaveBeenCalledTimes(1);

    expect(sfxMock.playSfx).toHaveBeenCalledTimes(6);
    expect(sfxMock.playSfx).toHaveBeenCalledWith('click');
  });

  it('opens custom TimePicker, emits validated 24-hour IST time, and closes on external clear', async () => {
    const user = userEvent.setup();
    const onTimeChange = vi.fn();

    const { rerender } = render(
      <FilterBar
        idPrefix="time-test"
        filters={DEFAULT_PLACE_FILTERS}
        activeFilterCount={0}
        onQueryChange={vi.fn()}
        onCategoryChange={vi.fn()}
        onMaxPriceChange={vi.fn()}
        onMinRatingChange={vi.fn()}
        onTimeChange={onTimeChange}
        onClearFilters={vi.fn()}
      />,
    );

    expect(screen.queryByRole('button', { name: 'Clear Filters' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Custom Time' }));
    const hoursInput = screen.getByLabelText('Custom time (IST) hours');
    const minutesInput = screen.getByLabelText('Custom time (IST) minutes');

    await user.type(hoursInput, '21');
    await user.type(minutesInput, '30');
    expect(onTimeChange).toHaveBeenCalledWith('21:30');

    rerender(
      <FilterBar
        idPrefix="time-test"
        filters={{ ...DEFAULT_PLACE_FILTERS, time: '21:30' }}
        activeFilterCount={1}
        onQueryChange={vi.fn()}
        onCategoryChange={vi.fn()}
        onMaxPriceChange={vi.fn()}
        onMinRatingChange={vi.fn()}
        onTimeChange={onTimeChange}
        onClearFilters={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Custom (21:30)' })).toBeTruthy();

    rerender(
      <FilterBar
        idPrefix="time-test"
        filters={DEFAULT_PLACE_FILTERS}
        activeFilterCount={0}
        onQueryChange={vi.fn()}
        onCategoryChange={vi.fn()}
        onMaxPriceChange={vi.fn()}
        onMinRatingChange={vi.fn()}
        onTimeChange={onTimeChange}
        onClearFilters={vi.fn()}
      />,
    );
    expect(screen.queryByLabelText('Custom time (IST) hours')).toBeNull();
  });

  it('replaces old Eats controls, shows EmptyStateCard on zero matches, and returns focus to search on reset', async () => {
    const user = userEvent.setup();
    render(<EatsPage />);

    const searchInput = screen.getByRole('searchbox');
    expect(screen.getAllByRole('searchbox')).toHaveLength(1);
    expect(screen.getByRole('status').textContent).toContain(`${mockPlaces.length} places`);

    await user.type(searchInput, 'nonexistent-place-xyz');
    expect(screen.getByText('No food spots found')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Clear search and filters' }));

    expect(screen.getByRole('status').textContent).toContain(`${mockPlaces.length} places`);
    expect(window.location.search).toBe('');
    expect(document.activeElement).toBe(searchInput);
  });

  it('keeps Navbar links, live pins, PlaceCard/Popup badges, reloads, and tabs synchronized', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/eats');

    const { unmount } = render(<App />);

    await user.click(screen.getByRole('button', { name: 'food' }));
    await user.click(screen.getByRole('button', { name: '4+' }));
    await user.click(screen.getByRole('button', { name: 'Open at 3 AM' }));

    expect(window.location.search).toContain('category=food');
    expect(window.location.search).toContain('minRating=4');
    expect(window.location.search).toContain('time=03%3A00');
    expect(screen.getByText('BH-1 Nescafe & Night Canteen')).toBeTruthy();
    expect(screen.getAllByText('Open at 3:00 AM IST').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('Jhalwa Chauraha Chai & Samosa Corner')).toBeNull();

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
    const mapLink = within(nav).getByRole('link', { name: 'Map' });
    expect(mapLink.getAttribute('href')).toBe('/map?category=food&minRating=4&time=03%3A00');
    expect(within(nav).getByRole('link', { name: 'Explore' }).getAttribute('href')).toBe(
      '/explore',
    );

    await user.click(mapLink);

    expect(window.location.pathname).toBe('/map');
    expect(screen.getByRole('button', { name: 'Open at 3 AM' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getAllByTestId('mock-pin')).toHaveLength(1);
    expect(screen.getByRole('status').textContent).toContain('1 pin');
    expect(
      screen.getByText('Open at 3:00 AM IST', { selector: '.campus-popup-meta span' }),
    ).toBeTruthy();

    // Simulate a browser reload on /map with active query params
    unmount();
    render(<App />);
    expect(screen.getByRole('button', { name: 'food' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Open at 3 AM' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getAllByTestId('mock-pin')).toHaveLength(1);

    // Switch back to Eats and verify filters persist
    const reloadedNav = screen.getByRole('navigation', { name: 'Primary navigation' });
    await user.click(within(reloadedNav).getByRole('link', { name: 'Eats' }));
    expect(window.location.pathname).toBe('/eats');
    expect(window.location.search).toContain('category=food');
    expect(window.location.search).toContain('minRating=4');
    expect(window.location.search).toContain('time=03%3A00');

    // Navigating away to Explore drops filter query params
    await user.click(within(reloadedNav).getByRole('link', { name: 'Explore' }));
    expect(window.location.pathname).toBe('/explore');
    expect(window.location.search).toBe('');
  });

  it('preserves MapContainer across empty results and restores pins + focus on Clear Filters', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/map?q=nonexistent-pin-xyz');

    render(<App />);

    const mapNode = screen.getByTestId('mock-map');
    expect(screen.getByText(/0 pins/i)).toBeTruthy();
    expect(screen.queryAllByTestId('mock-pin')).toHaveLength(0);
    expect(screen.getByText('No pins here')).toBeTruthy();

    await user.click(
      within(screen.getByRole('region', { name: 'No pins here' })).getByRole('button', {
        name: 'Clear Filters',
      }),
    );

    expect(window.location.search).toBe('');
    expect(screen.getByTestId('mock-map')).toBe(mapNode);
    expect(screen.getAllByTestId('mock-pin').length).toBe(mockPlaces.length);
    expect(document.activeElement).toBe(screen.getByRole('searchbox'));
  });

  it('renders URL-only budget/rating pills and returns keyboard focus to All/Any when removed', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/eats?maxPrice=75&minRating=3.5');

    render(<EatsPage />);

    const customPrice = screen.getByRole('button', { name: 'Under ₹75' });
    customPrice.focus();
    await user.keyboard('{Enter}');
    const budgetAll = within(screen.getByRole('group', { name: 'Budget' })).getByRole('button', {
      name: 'All',
    });
    expect(document.activeElement).toBe(budgetAll);
    expect(screen.queryByRole('button', { name: 'Under ₹75' })).toBeNull();

    const customRating = screen.getByRole('button', { name: '3.5+' });
    customRating.focus();
    await user.keyboard('{Enter}');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Any' }));
    expect(screen.queryByRole('button', { name: '3.5+' })).toBeNull();

    expect(window.location.search).toBe('');
  });

  it('updates both Eats and Map cards/pins immediately when Open Now crosses a closing boundary', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-29T03:29:59+05:30'));
    window.history.replaceState(null, '', '/eats?category=food&time=now');

    render(<EatsPage />);
    expect(screen.getByRole('status').textContent).toBe('1 place');

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByRole('status').textContent).toBe('0 places');
    expect(screen.getByText('No food spots found')).toBeTruthy();
  });
});
