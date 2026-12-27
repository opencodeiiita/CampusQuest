// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import StarRating from './StarRating';

afterEach(() => {
  cleanup();
});

describe('StarRating', () => {
  it('renders read-only accessible rating and clamps out-of-range or NaN values', () => {
    const { rerender } = render(<StarRating value={4.5} readOnly />);
    expect(screen.getByRole('img', { name: '4.5 out of 5 stars' })).toBeTruthy();

    rerender(<StarRating value={9} />);
    expect(screen.getByRole('img', { name: '5 out of 5 stars' })).toBeTruthy();

    rerender(<StarRating value={-2} readOnly />);
    expect(screen.getByRole('img', { name: '0 out of 5 stars' })).toBeTruthy();

    rerender(<StarRating value={Number.NaN} readOnly />);
    expect(screen.getByRole('img', { name: '0 out of 5 stars' })).toBeTruthy();
  });

  it('supports interactive selection via click and updates checked state', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    function Wrapper() {
      const [rating, setRating] = useState(2);
      return (
        <StarRating
          value={rating}
          onChange={(next) => {
            onChange(next);
            setRating(next);
          }}
        />
      );
    }

    render(<Wrapper />);
    expect(screen.getByRole('radiogroup', { name: 'Your rating' })).toBeTruthy();

    const star2 = screen.getByRole('radio', { name: 'Rate 2 out of 5 stars' }) as HTMLInputElement;
    const star4 = screen.getByRole('radio', { name: 'Rate 4 out of 5 stars' }) as HTMLInputElement;

    expect(star2.checked).toBe(true);
    expect(star4.checked).toBe(false);

    await user.click(star4);
    expect(onChange).toHaveBeenCalledWith(4);
    expect(star4.checked).toBe(true);
    expect(star2.checked).toBe(false);
  });

  it('resets hover preview on pointer leave and keydown', () => {
    const onChange = vi.fn();
    render(<StarRating value={1} onChange={onChange} size="lg" />);

    const group = screen.getByRole('radiogroup', { name: 'Your rating' });
    const label5 = screen.getByLabelText('Rate 5 out of 5 stars').closest('div')!.querySelector('label')!;

    fireEvent.pointerEnter(label5, { pointerType: 'mouse' });
    fireEvent.pointerLeave(group);
    fireEvent.keyDown(group, { key: 'ArrowRight' });

    expect(onChange).not.toHaveBeenCalled();
  });
});
