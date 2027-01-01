// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import App from '../../App';
import { playSfx } from '../../lib/audio';
import { mockPlaces } from '../../lib/mockPlaces';
import EatsPage from './EatsPage';

vi.mock('../../lib/audio', () => ({ playSfx: vi.fn(), isMuted: () => true }));
vi.mock('../../lib/auth', () => ({
  getAuthConfig: async () => ({ devAuth: false }),
  getCurrentUser: async () => null,
  getAuthProviders: async () => ({}),
}));

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

it('replaces the current URL, preserves unrelated params, restores on reload and clears', async () => {
  window.history.replaceState(null, '', '/eats?from=home#results');
  const user = userEvent.setup();
  const length = window.history.length;
  const view = render(<EatsPage />);
  await user.type(screen.getByRole('searchbox'), 'chai');
  fireEvent.change(screen.getByLabelText('Custom time (IST)'), { target: { value: '03:15' } });
  expect(window.history.length).toBe(length);
  expect(window.location.search).toBe('?from=home&q=chai&time=03%3A15');
  view.unmount();
  render(<EatsPage />);
  expect(screen.getByDisplayValue('03:15')).toBeTruthy();
  expect(screen.getByText('No matching places')).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Clear Filters' }));
  expect(window.location.search + window.location.hash).toBe('?from=home#results');
  expect(screen.getByRole('status').textContent).toBe(`${mockPlaces.length} places`);
  expect(document.activeElement).toBe(screen.getByRole('searchbox'));
});

it('keeps Eats results and real Leaflet pins in sync on both tab switches', async () => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  window.history.replaceState(null, '', '/eats?other=1');
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole('button', { name: 'Open at 3 AM' }));
  expect(playSfx).toHaveBeenCalledWith('click');
  await user.click(screen.getByRole('button', { name: /^food$/i }));
  await user.click(screen.getByRole('button', { name: '4+' }));
  expect(screen.getByText('1 place')).toBeTruthy();
  await user.click(screen.getByRole('link', { name: 'Map' }));
  expect(window.location.pathname + window.location.search).toBe(
    '/map?category=food&minRating=4&time=03%3A00',
  );
  expect(await screen.findByRole('button', { name: /Night Canteen \(Food\)/ })).toBeTruthy();
  expect(document.querySelectorAll('.campus-marker')).toHaveLength(1);
  await user.click(screen.getByRole('button', { name: '₹25' }));
  expect(screen.getByText('No pins here')).toBeTruthy();
  expect(document.querySelector('.campus-marker')).toBeNull();
  await user.click(screen.getByRole('link', { name: 'Eats' }));
  expect(screen.getByText('No matching places')).toBeTruthy();
  expect(screen.getByRole('button', { name: '₹25' }).getAttribute('aria-pressed')).toBe('true');
  await user.click(screen.getByRole('link', { name: 'Profile' }));
  expect(window.location.search).toBe('');
});

it('updates Open Now at closing time and restores same-page history changes', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-28T03:29:59+05:30'));
  window.history.replaceState(null, '', '/eats?category=food&time=now');
  render(<EatsPage />);
  expect(screen.getByText('1 place')).toBeTruthy();
  act(() => {
    vi.advanceTimersByTime(1000);
  });
  expect(screen.getByText('No matching places')).toBeTruthy();
  window.history.replaceState(null, '', '/eats?q=chai');
  fireEvent(window, new PopStateEvent('popstate'));
  expect(screen.getByDisplayValue('chai')).toBeTruthy();
  expect(screen.getByText(/Chai & Samosa/)).toBeTruthy();
});
