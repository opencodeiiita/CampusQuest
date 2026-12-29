// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { FormEvent } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockPlaces } from '../../lib/mockPlaces';
import PlaceCard, { PlaceBadges } from './PlaceCard';

const place = mockPlaces[0]!;

afterEach(cleanup);

describe('PlaceBadges', () => {
  it('keeps the category visible as scheduled hours change to closed or unlisted', () => {
    // Mock places show availability at 9:30 PM on Monday.
    const eveningHours = {
      dayOfWeek: 1,
      openTime: '21:00',
      closeTime: '21:31',
      crossesMidnight: false,
    };
    const scheduledPlace = {
      ...place,
      hours: [eveningHours],
    };
    const { rerender } = render(<PlaceBadges place={scheduledPlace} />);
    expect(screen.getByText(place.category)).toBeTruthy();
    expect(screen.getByText('Open')).toBeTruthy();

    rerender(
      <PlaceBadges
        place={{ ...scheduledPlace, hours: [{ ...eveningHours, closeTime: '21:30' }] }}
      />,
    );
    expect(screen.queryByText('Open')).toBeNull();
    expect(screen.getByText('Closed')).toBeTruthy();

    rerender(<PlaceBadges place={{ ...scheduledPlace, hours: [] }} />);
    expect(screen.queryByText('Closed')).toBeNull();
    expect(screen.getByText('Hours unlisted')).toBeTruthy();
    expect(screen.getByText(place.category)).toBeTruthy();
  });
});

describe('PlaceCard', () => {
  it('opens details from the keyboard without submitting its surrounding form', async () => {
    const user = userEvent.setup();
    const select = vi.fn();
    const submit = vi.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault());
    render(
      <form onSubmit={submit}>
        <PlaceCard place={{ ...place, items: [], avgCostForTwo: 0 }} onSelect={select} />
      </form>,
    );

    const card = screen.getByRole('button', { name: new RegExp(place.name) });
    expect(card.getAttribute('aria-haspopup')).toBe('dialog');
    expect(screen.getByText('Free')).toBeTruthy();
    await user.tab();
    expect(document.activeElement).toBe(card);
    await user.keyboard('{Enter}');
    expect(select).toHaveBeenCalledTimes(1);
    expect(submit).not.toHaveBeenCalled();
  });
});
