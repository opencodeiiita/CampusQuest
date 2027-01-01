// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import EatsPage from './EatsPage';

vi.mock('../../lib/audio', () => ({ playSfx: vi.fn() }));

afterEach(cleanup);

it('returns focus to search when the empty-state reset button disappears', async () => {
  const user = userEvent.setup();
  render(<EatsPage />);
  const search = screen.getByRole('searchbox');
  await user.type(search, 'zzzzz');
  screen.getByRole('button', { name: 'Clear search and filters' }).focus();
  await user.keyboard('{Enter}');

  expect(document.activeElement).toBe(search);
  await user.keyboard('chai');
  expect(screen.getByRole('status').textContent).toBe('1 place');
  expect(screen.getByText(/Jhalwa Chauraha Chai/)).toBeTruthy();
});
