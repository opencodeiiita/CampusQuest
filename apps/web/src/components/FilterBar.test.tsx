// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sfxMock = vi.hoisted(() => ({
  playSfx: vi.fn(),
  isMuted: vi.fn(() => false),
  setMuted: vi.fn(),
}));

vi.mock('../lib/audio', () => sfxMock);

import { DEFAULT_FILTERS, type PlaceFilters } from '../hooks/usePlaceFilters';
import FilterBar from './FilterBar';

beforeEach(() => {
  sfxMock.playSfx.mockClear();
});

afterEach(cleanup);

describe('FilterBar', () => {
  it('renders all 5 filter controls and triggers playSfx click on toggles', async () => {
    const user = userEvent.setup();
    const onFilterChange = vi.fn();
    const onClearFilters = vi.fn();

    render(
      <FilterBar
        filters={DEFAULT_FILTERS}
        onFilterChange={onFilterChange}
        onClearFilters={onClearFilters}
        hasActiveFilters={false}
      />,
    );

    expect(screen.getByRole('searchbox')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Clear Filters' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'food' }));
    expect(onFilterChange).toHaveBeenCalledWith('category', 'food');
    expect(sfxMock.playSfx).toHaveBeenCalledWith('click');

    await user.click(screen.getByRole('button', { name: 'Under ₹50' }));
    expect(onFilterChange).toHaveBeenCalledWith('maxPrice', 50);

    await user.click(screen.getByRole('button', { name: '4+' }));
    expect(onFilterChange).toHaveBeenCalledWith('minRating', 4);

    await user.click(screen.getByRole('button', { name: 'Open at 3 AM' }));
    expect(onFilterChange).toHaveBeenCalledWith('time', '03:00');
  });

  it('shows Clear Filters when any filter is active and toggles mobile panel', async () => {
    const user = userEvent.setup();
    const activeFilters: PlaceFilters = {
      ...DEFAULT_FILTERS,
      category: 'food',
      maxPrice: 150,
    };
    const onClearFilters = vi.fn();

    render(
      <FilterBar
        filters={activeFilters}
        onFilterChange={vi.fn()}
        onClearFilters={onClearFilters}
        hasActiveFilters
      />,
    );

    const toggle = screen.getByRole('button', { name: /^Filters/i });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    await user.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');

    const clearBtn = screen.getByRole('button', { name: 'Clear Filters' });
    await user.click(clearBtn);
    expect(onClearFilters).toHaveBeenCalledTimes(1);
    expect(sfxMock.playSfx).toHaveBeenCalledWith('click');
  });
});
