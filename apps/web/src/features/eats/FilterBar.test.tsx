// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../../App';
import { playSfx } from '../../lib/audio';

vi.mock(import('../../lib/audio'), async (importOriginal) => ({
  ...(await importOriginal()),
  playSfx: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  // Pin to Monday 03:00 IST (Sunday 21:30 UTC) so overnight fixtures are deterministic.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-27T21:30:00Z'));
  vi.stubGlobal('scrollTo', vi.fn());
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  history.replaceState(null, '', '/');
});

it('syncs filters across Eats, Map, reload, empty state, and Clear Filters without history spam', async () => {
  history.replaceState(null, '', '/eats?category=food');
  const user = userEvent.setup();
  const app = render(<App />);

  const initialHistoryLength = history.length;
  await user.click(screen.getByRole('button', { name: 'Open at 3 AM' }));
  expect(history.length).toBe(initialHistoryLength);
  expect(playSfx).toHaveBeenCalledWith('click');
  expect(screen.getByText('1 place')).toBeTruthy();

  await user.click(screen.getByRole('link', { name: 'Map' }));
  expect(location.pathname).toBe('/map');
  expect(new URLSearchParams(location.search).get('time')).toBe('03:00');
  expect(new URLSearchParams(location.search).get('category')).toBe('food');
  expect(document.querySelectorAll('.campus-marker')).toHaveLength(1);

  // Reloading preserves filtered pins.
  app.unmount();
  render(<App />);
  expect(document.querySelectorAll('.campus-marker')).toHaveLength(1);

  await user.type(screen.getByRole('searchbox'), 'library');
  expect(screen.getByText('No pins here')).toBeTruthy();

  await user.click(screen.getByRole('link', { name: 'Eats' }));
  expect(screen.getByText('No matching places')).toBeTruthy();

  await user.click(screen.getByRole('button', { name: 'Clear Filters' }));
  expect(location.search).toBe('');
  expect(screen.getByText('7 places')).toBeTruthy();
});

it('supports custom IST time selection and clearing via the retro TimePicker', async () => {
  history.replaceState(null, '', '/eats');
  const user = userEvent.setup();
  render(<App />);

  const hours = screen.getByRole('spinbutton', { name: 'Custom time (IST) hours' });
  const minutes = screen.getByRole('spinbutton', { name: 'Custom time (IST) minutes' });

  await user.type(hours, '03');
  await user.type(minutes, '00');
  expect(new URLSearchParams(location.search).get('time')).toBe('03:00');
  expect(playSfx).toHaveBeenCalledWith('click');
  expect(screen.getByText('2 places')).toBeTruthy();

  await user.click(screen.getByRole('button', { name: 'Clear Custom time (IST)' }));
  expect(new URLSearchParams(location.search).get('time')).toBeNull();
  expect(screen.getByText('7 places')).toBeTruthy();
});
