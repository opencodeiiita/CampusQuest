// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../App';
import { playSfx } from '../../lib/audio';
import { mockPlaces } from '../../lib/mockPlaces';
import MapPage from '../map/MapPage';
import EatsPage from './EatsPage';

vi.mock('../../lib/audio', () => ({
  playSfx: vi.fn(),
  isMuted: () => false,
  setMuted: vi.fn(),
}));

vi.mock('../../lib/auth', () => ({
  getAuthConfig: async () => ({ devAuth: false }),
  getCurrentUser: async () => null,
  getAuthProviders: async () => ({ github: false, google: false }),
}));

beforeEach(() => {
  window.history.replaceState(null, '', '/eats');
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.useRealTimers();
});

function button(name: string | RegExp) {
  return screen.getByRole('button', { name });
}

function pins() {
  return Array.from(document.querySelectorAll('.campus-marker'), (pin) =>
    pin.getAttribute('title'),
  );
}

describe('FilterBar', () => {
  it('opens the compact panel by keyboard, plays a click per toggle and shows the active count', async () => {
    const user = userEvent.setup();
    render(<EatsPage />);
    const toggle = within(screen.getByRole('search', { name: 'Filter places' })).getByRole(
      'button',
      { name: 'Filters' },
    );
    expect(document.getElementById(toggle.getAttribute('aria-controls')!)).toBeTruthy();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('button', { name: 'Clear Filters' })).toBeNull();
    toggle.focus();
    await user.keyboard('{Enter}');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    await user.click(button('study'));
    await user.click(button('Up to ₹50'));
    await user.click(button('4+'));
    expect(toggle.textContent).toContain('3');
    expect(screen.getByRole('status').textContent).toBe('1 place');
    expect(vi.mocked(playSfx).mock.calls).toEqual([['click'], ['click'], ['click'], ['click']]);
    await user.click(button('Clear Filters'));
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(screen.getByRole('searchbox'));
    expect(window.location.search).toBe('');
  });

  it('keeps a single hours selection when editing 03:00 and restoring history', async () => {
    const user = userEvent.setup();
    render(<EatsPage />);
    await user.click(button('Open Now'));
    await user.click(button('Custom Time'));
    expect(button('Open Now').getAttribute('aria-pressed')).toBe('false');
    expect(window.location.search).toBe('');
    await user.type(screen.getByLabelText('Custom time (IST) hours'), '03');
    const minutes = screen.getByLabelText('Custom time (IST) minutes');
    await user.type(minutes, '00');
    expect(window.location.search).toBe('?time=03%3A00');
    expect(button('Open at 3 AM').getAttribute('aria-pressed')).toBe('false');
    expect(button('Custom Time · 03:00').getAttribute('aria-pressed')).toBe('true');
    expect(document.activeElement).toBe(minutes);
    await user.keyboard('{ArrowUp}');
    expect(window.location.search).toBe('?time=03%3A01');
    await user.click(button('Clear Custom time (IST)'));
    expect(window.location.search).toBe('');
    expect(document.activeElement).toBe(screen.getByLabelText('Custom time (IST) hours'));
    act(() => {
      window.history.replaceState(null, '', '/eats?category=study&time=24:10');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.queryByRole('spinbutton', { name: /minutes/ })).toBeNull();
    expect(button('Any Time').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText(mockPlaces[4]!.name)).toBeTruthy();
    expect(window.location.search).toBe('?category=study');
  });

  it('edits the 3 AM preset by keyboard, closes nested controls and clears both segments', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/eats?time=03:00');
    render(<EatsPage />);
    const toggle = button('Filters, 1 active');
    await user.click(toggle);
    await user.click(button('Custom Time'));
    const hours = screen.getByRole('spinbutton', { name: /hours$/ });
    const minutes = screen.getByRole('spinbutton', { name: /minutes$/ });
    expect(hours.getAttribute('aria-valuenow')).toBe('3');
    expect(minutes.getAttribute('aria-valuenow')).toBe('0');
    const quick = button(/Toggle quick time controls/);
    await user.click(quick);
    button('21:30').focus();
    await user.keyboard('{Enter}');
    expect(window.location.search).toBe('?time=21%3A30');
    expect(document.activeElement).toBe(quick);
    await user.keyboard('{Enter}{Escape}');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    await user.clear(hours);
    await user.clear(minutes);
    expect(window.location.search).toBe('');
    await user.keyboard('{Escape}');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle);
  });

  it('displays and removes URL-only price and fractional rating choices', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/eats?maxPrice=75&minRating=3.5');
    render(<EatsPage />);
    expect(screen.getByText('Up to ₹75 · 3.5+ stars')).toBeTruthy();
    for (const [label, group, reset] of [
      ['Up to ₹75', 'Budget', 'All'],
      ['3.5+', 'Rating', 'Any'],
    ] as const) {
      const pill = button(label);
      expect(pill.getAttribute('aria-pressed')).toBe('true');
      pill.focus();
      await user.keyboard('{Enter}');
      const options = within(screen.getByRole('group', { name: group }));
      expect(document.activeElement).toBe(options.getByRole('button', { name: reset }));
      expect(screen.queryByRole('button', { name: label })).toBeNull();
    }
    expect(window.location.search).toBe('');
  });
});

describe('Eats and Map', () => {
  it('shares the five active filters in native links, live pins, reloads and reverse navigation', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/eats/?ref=landing#results');
    const view = render(<App />);
    await user.click(screen.getByRole('searchbox'));
    await user.paste('HOSTEL\uFFFD');
    expect(window.location.search).toBe('?ref=landing&q=HOSTEL');
    await user.click(button('food'));
    await user.click(button('Up to ₹50'));
    await user.click(button('4+'));
    await user.click(button('Open at 3 AM'));
    const query = '?q=HOSTEL&category=food&maxPrice=50&minRating=4&time=03%3A00';
    expect(screen.getByRole('status').textContent).toBe('1 place');
    expect(screen.getByText(mockPlaces[0]!.name)).toBeTruthy();
    const map = screen.getByRole('link', { name: 'Map' });
    expect(map.getAttribute('href')).toBe('/map' + query);
    expect(screen.getByRole('link', { name: 'Explore' }).getAttribute('href')).toBe('/explore');
    await user.click(map);
    expect(window.location.search).toBe(query);
    expect(pins()).toEqual([mockPlaces[0]!.name]);
    view.unmount();
    render(<App />);
    expect(pins()).toEqual([mockPlaces[0]!.name]);
    expect(button('Open at 3 AM').getAttribute('aria-pressed')).toBe('true');
    await user.clear(screen.getByRole('searchbox'));
    await user.click(button('Any Time'));
    expect(pins()).toEqual([mockPlaces[0]!.name, mockPlaces[1]!.name]);
    await user.click(screen.getByRole('link', { name: 'Eats' }));
    expect(screen.getByRole('status').textContent).toBe('2 places');
    expect(window.location.search).toBe('?category=food&maxPrice=50&minRating=4');
    await user.click(screen.getByRole('link', { name: 'Explore' }));
    expect(window.location.search).toBe('');
  });

  it('keeps budget, rating and clear in sync from Map back to Eats', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/map?category=food');
    render(<App />);
    await user.click(button('Up to ₹25'));
    expect(pins()).toEqual([mockPlaces[1]!.name]);
    await user.click(button('Free'));
    expect(pins()).toEqual([]);
    await user.click(button('food'));
    expect(pins()).toHaveLength(4);
    await user.click(button('4+'));
    expect(pins()).toEqual([mockPlaces[4]!.name]);
    expect(screen.getByRole('link', { name: 'Eats' }).getAttribute('href')).toBe(
      '/eats?maxPrice=0&minRating=4',
    );
    await user.click(button('Clear Filters'));
    await user.click(screen.getByRole('link', { name: 'Eats' }));
    expect(window.location.search).toBe('');
    expect(screen.getByRole('status').textContent).toBe('7 places');
  });

  it.each([
    ['/eats', EatsPage, 'No matching places', 'places'],
    ['/map', MapPage, 'No pins here', 'pins'],
  ] as const)(
    'clears the empty state and restores keyboard focus on %s',
    async (path, Page, heading, unit) => {
      const user = userEvent.setup();
      window.history.replaceState(null, '', path + '?time=01:30&category=food');
      const { container } = render(<Page />);
      const map = container.querySelector('.leaflet-container');
      const search = screen.getByRole('searchbox');
      await user.type(search, 'xyz?');
      expect(screen.getByRole('status').textContent).toBe(
        path === '/map' ? 'Open at 1:30 AM IST 0 pins' : '0 places',
      );
      expect(pins()).toEqual([]);
      const empty = screen.getByRole('region', { name: heading });
      within(empty).getByRole('button', { name: 'Clear search and filters' }).focus();
      await user.keyboard(' ');
      expect(window.location.search).toBe('');
      expect(document.activeElement).toBe(search);
      expect(screen.queryByLabelText('Custom time (IST) hours')).toBeNull();
      expect(screen.getByRole('status').textContent).toBe(`${mockPlaces.length} ${unit}`);
      if (path === '/map') {
        expect(map).toBeTruthy();
        expect(container.querySelector('.leaflet-container')).toBe(map);
        expect(pins()).toEqual(mockPlaces.map((place) => place.name));
      }
    },
  );

  it('updates a still-open detail sheet when the last match closes', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-29T03:29:59+05:30'));
    window.history.replaceState(null, '', '/eats?category=food&time=now');
    const { container } = render(<EatsPage />);
    expect(screen.getByRole('status').textContent).toBe('1 place');
    const dialog = container.querySelector('dialog')!;
    dialog.showModal = () => dialog.setAttribute('open', '');
    fireEvent.click(button(/BH-1 Nescafe/));
    expect(within(dialog).getByText('Open now')).toBeTruthy();
    act(() => vi.advanceTimersByTime(1000));
    expect(within(dialog).getByText('Closed now')).toBeTruthy();
    expect(within(dialog).getByText(/Tue,? 3:30 AM IST/)).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('0 places');
  });

  it('keeps both 3 AM results on a weekday and refreshes live pins at closing time', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-29T03:29:59+05:30'));
    window.history.replaceState(null, '', '/map?time=03:00');
    render(<MapPage />);
    const canteen = button(/BH-1 Nescafe.*Food/);
    const clinic = button(/Health Centre.*Essentials/);
    expect(pins()).toEqual([canteen.title, clinic.title]);
    fireEvent.click(button('Open Now'));
    expect(pins()).toHaveLength(2);
    act(() => vi.advanceTimersByTime(1000));
    expect(pins()).toEqual([clinic.title]);
    expect(button(/Health Centre/)).toBe(clinic);
    expect(window.location.search).toBe('?time=now');
  });

  it('shows Sunday clinic hours on both the card and the actual Leaflet popup', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-27T00:10:00+05:30'));
    window.history.replaceState(null, '', '/eats?q=ambulance&time=03:00');
    const view = render(<EatsPage />);
    expect(button(/Health Centre/).textContent).toContain('Open at 3:00 AM IST');
    view.unmount();
    window.history.replaceState(null, '', '/map?q=ambulance&time=03:00');
    render(<MapPage />);
    fireEvent.click(button(/Health Centre/));
    expect(screen.getByRole('status').textContent).toContain('Open at 3:00 AM IST');
    expect(
      screen.getByText('Open at 3:00 AM IST', { selector: '.campus-popup-meta span' }),
    ).toBeTruthy();
    expect(screen.queryByText('Hours unlisted')).toBeNull();
  });
});
