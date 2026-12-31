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
    <div data-testid="mock-leaflet-map">{children}</div>
  ),
  TileLayer: () => null,
  Marker: ({ title, children }: { title?: string; children?: ReactNode }) => (
    <div data-testid="map-marker" data-title={title}>
      {children}
    </div>
  ),
  Popup: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
}));

import App from '../../App';
import FilterBar from './FilterBar';
import { usePlaceFilters } from './usePlaceFilters';

function FilterBarHarness() {
  const {
    filters,
    activeCount,
    setQuery,
    setCategory,
    setMaxPrice,
    setMinRating,
    setTime,
    clearFilters,
  } = usePlaceFilters();

  return (
    <FilterBar
      filters={filters}
      activeCount={activeCount}
      onQueryChange={setQuery}
      onCategoryChange={setCategory}
      onMaxPriceChange={setMaxPrice}
      onMinRatingChange={setMinRating}
      onTimeChange={setTime}
      onClear={clearFilters}
    />
  );
}

beforeEach(() => {
  sfxMock.playSfx.mockClear();
  window.history.replaceState(null, '', '/eats');
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('FilterBar & usePlaceFilters URL synchronization', () => {
  it('syncs active filters to URL with replaceState and clears back to clean URL', async () => {
    const user = userEvent.setup();
    const replaceSpy = vi.spyOn(window.history, 'replaceState');
    const pushSpy = vi.spyOn(window.history, 'pushState');

    render(<FilterBarHarness />);

    expect(screen.queryByRole('button', { name: 'Clear Filters' })).toBeNull();

    await user.type(screen.getByRole('searchbox'), 'chai');
    await user.click(screen.getByRole('button', { name: 'food' }));
    await user.click(screen.getByRole('button', { name: 'Under ₹150' }));
    await user.click(screen.getByRole('button', { name: '4+' }));
    await user.click(screen.getByRole('button', { name: 'Open at 3 AM' }));

    const params = new URLSearchParams(window.location.search);
    expect(params.get('q')).toBe('chai');
    expect(params.get('category')).toBe('food');
    expect(params.get('maxPrice')).toBe('150');
    expect(params.get('minRating')).toBe('4');
    expect(params.get('time')).toBe('03:00');
    expect(replaceSpy).toHaveBeenCalled();
    expect(pushSpy).not.toHaveBeenCalled();
    expect(sfxMock.playSfx).toHaveBeenCalledWith('click');

    const clearButton = screen.getByRole('button', { name: 'Clear Filters' });
    await user.click(clearButton);

    expect(window.location.search).toBe('');
    expect(screen.queryByRole('button', { name: 'Clear Filters' })).toBeNull();
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('');
  });

  it('supports custom time selection via TimePicker and restores from malformed URL params', async () => {
    const user = userEvent.setup();
    window.history.replaceState(
      null,
      '',
      '/eats?category=invalid&maxPrice=-9&minRating=99&time=21:30',
    );

    render(<FilterBarHarness />);

    // Invalid params dropped, valid custom time preserved & TimePicker open.
    const typeGroup = screen.getByRole('group', { name: 'Type' });
    const budgetGroup = screen.getByRole('group', { name: 'Budget' });
    expect(within(typeGroup).getByRole('button', { name: 'All' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(
      within(budgetGroup).getByRole('button', { name: 'All' }).getAttribute('aria-pressed'),
    ).toBe('true');
    expect(screen.getByRole('button', { name: 'Custom Time' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByRole('spinbutton', { name: 'Open at (IST) hours' }).getAttribute('aria-valuenow')).toBe('21');

    await user.click(screen.getByRole('button', { name: 'Clear Open at (IST)' }));
    expect(new URLSearchParams(window.location.search).get('time')).toBeNull();
    expect(screen.getByRole('button', { name: 'Any Time' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
  });

  it('updates filters when browser popstate fires', () => {
    render(<FilterBarHarness />);

    window.history.replaceState(null, '', '/eats?category=study&time=03:00');
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(screen.getByRole('button', { name: 'study' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Open at 3 AM' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
  });
});

describe('Eats and Map filter synchronization via App navigation', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/me')) {
          return new Response(null, { status: 401 });
        }
        return new Response(JSON.stringify({ devAuth: false, github: false, google: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }),
    );
  });

  it('preserves active filters (Open at 3 AM) when switching from Eats to Map and back', async () => {
    const user = userEvent.setup();
    // Freeze clock to Wednesday Dec 30 2026 10:00 UTC (15:30 IST) so 03:00 IST is deterministic.
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-30T10:00:00.000Z'));

    try {
      window.history.replaceState(null, '', '/eats');
      render(<App initialRole="student" />);

      await user.click(screen.getByRole('button', { name: 'Open at 3 AM' }));
      expect(screen.getByText('BH-1 Nescafe & Night Canteen')).toBeTruthy();
      expect(screen.queryByText('Jhalwa Chauraha Chai & Samosa Corner')).toBeNull();

      const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
      await user.click(within(nav).getByRole('link', { name: 'Map' }));

      expect(window.location.pathname).toBe('/map');
      expect(new URLSearchParams(window.location.search).get('time')).toBe('03:00');
      expect(screen.getByRole('button', { name: 'Open at 3 AM' }).getAttribute('aria-pressed')).toBe(
        'true',
      );

      const markers = screen.getAllByTestId('map-marker');
      expect(markers.map((el) => el.getAttribute('data-title'))).toEqual([
        'BH-1 Nescafe & Night Canteen',
        'IIITA Health Centre & Ambulance Bay',
      ]);

      // Trigger empty state on Map, reset via EmptyStateCard, then switch back to Eats.
      await user.type(screen.getByRole('searchbox'), 'nonexistent-spot');
      expect(screen.queryByTestId('mock-leaflet-map')).toBeNull();
      await user.click(screen.getByRole('button', { name: 'Reset Filters' }));

      expect(screen.getAllByTestId('map-marker')).toHaveLength(7);
      expect(window.location.search).toBe('');

      await user.click(within(nav).getByRole('link', { name: 'Eats' }));
      expect(window.location.pathname).toBe('/eats');
      expect(screen.getByText('Jhalwa Chauraha Chai & Samosa Corner')).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });
});
