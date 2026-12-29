// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import StarRating from './StarRating';

afterEach(cleanup);

describe('StarRating', () => {
  it('wraps keyboard selection within one rating without changing another', async () => {
    const user = userEvent.setup();
    const other = vi.fn();
    function Ratings() {
      const [rating, setRating] = useState(5);
      return (
        <>
          <StarRating value={rating} onChange={setRating} />
          <StarRating value={3} onChange={other} />
        </>
      );
    }
    render(<Ratings />);
    const [first, second] = screen.getAllByRole('radiogroup', { name: 'Your rating' });
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(
      within(first!).getByRole('radio', { checked: true, name: 'Rate 1 out of 5 stars' }),
    );
    await user.tab();
    expect(document.activeElement).toBe(
      within(second!).getByRole('radio', { checked: true, name: 'Rate 3 out of 5 stars' }),
    );
    expect(other).not.toHaveBeenCalled();
  });

  it('announces a fractional read-only score without offering editable stars', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<StarRating value={4.5} onChange={onChange} readOnly />);
    await user.click(screen.getByRole('img', { name: '4.5 out of 5 stars' }));
    expect(screen.queryByRole('radio')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});
