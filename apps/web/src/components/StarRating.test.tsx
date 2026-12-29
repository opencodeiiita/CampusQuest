
// @vitest-environment jsdom

import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import StarRating from './StarRating';

describe('StarRating', () => {
  it('renders a read-only rating with an accessible label', () => {
    render(<StarRating value={4} readOnly />);

    expect(screen.getByRole('img', { name: '4 out of 5 stars' })).toBeTruthy();
    expect(screen.queryByRole('radiogroup')).toBeNull();
  });

  it('clamps values outside the supported range', () => {
    const { rerender } = render(<StarRating value={8} readOnly />);

    expect(screen.getByRole('img', { name: '5 out of 5 stars' })).toBeTruthy();

    rerender(<StarRating value={-2} readOnly />);

    expect(screen.getByRole('img', { name: '0 out of 5 stars' })).toBeTruthy();
  });

  it('treats a non-finite value as zero', () => {
    render(<StarRating value={Number.NaN} readOnly />);

    expect(screen.getByRole('img', { name: '0 out of 5 stars' })).toBeTruthy();
  });

  it('selects a rating and calls onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<StarRating value={2} onChange={onChange} />);

    await user.click(screen.getByRole('radio', { name: 'Rate 4 out of 5 stars' }));

    expect(onChange).toHaveBeenCalledWith(4);
  });

  it('supports keyboard selection', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<StarRating value={2} onChange={onChange} />);

    await user.tab();
    await user.keyboard('{ArrowRight}');

    expect(onChange).toHaveBeenCalled();
  });

  it('previews a hovered rating and resets when the pointer leaves', () => {
  const { container } = render(<StarRating value={2} onChange={vi.fn()} />);

  const fourthStar = screen.getByRole('radio', { name: 'Rate 4 out of 5 stars' })
    .parentElement?.querySelector('label');

  expect(fourthStar).not.toBeNull();

  const getStarWidths = () =>
    Array.from(container.querySelectorAll('svg rect')).map((rect) =>
      rect.getAttribute('width'),
    );

  expect(getStarWidths()).toEqual(['18', '18', '0', '0', '0']);

  fireEvent.pointerEnter(fourthStar!, { pointerType: 'mouse' });

  expect(getStarWidths()).toEqual(['18', '18', '18', '18', '0']);

  fireEvent.pointerLeave(screen.getByRole('radiogroup'));

  expect(getStarWidths()).toEqual(['18', '18', '0', '0', '0']);
});
