// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { playSfx } from '../lib/audio';
import Navbar from './Navbar';

vi.mock('../lib/audio', () => ({
  isMuted: () => false,
  setMuted: vi.fn(),
  playSfx: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  delete document.documentElement.dataset.theme;
});

describe('Navbar', () => {
  it('renders title, edition, navigation tabs, and hides Admin for student role', () => {
    render(
      <Navbar
        appName="CampusQuest: Jhalwa Edition"
        activeTab="eats"
        role="student"
        onNavigate={vi.fn()}
        onRoleChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: /CampusQuest/i })).toBeTruthy();
    expect(screen.getByText('Jhalwa Edition')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Eats' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Explore' }).getAttribute('aria-current')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Admin' })).toBeNull();
  });

  it('shows Admin tab for moderator, navigates on click, and supports theme toggle', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();

    render(
      <Navbar
        appName="CampusQuest: Jhalwa Edition"
        activeTab="explore"
        role="moderator"
        onNavigate={onNavigate}
        onRoleChange={vi.fn()}
      />,
    );

    const adminLink = screen.getByRole('link', { name: 'Admin' });
    await user.click(adminLink);
    expect(onNavigate).toHaveBeenCalledWith('/admin');
    expect(playSfx).toHaveBeenCalledWith('click');

    const themeBtn = screen.getByRole('button', { name: 'Night mode' });
    expect(themeBtn.getAttribute('aria-pressed')).toBe('false');

    await user.click(themeBtn);
    expect(document.documentElement.dataset.theme).toBe('night');
    expect(themeBtn.getAttribute('aria-pressed')).toBe('true');

    await user.click(themeBtn);
    expect(document.documentElement.dataset.theme).toBe('day');
    expect(themeBtn.getAttribute('aria-pressed')).toBe('false');
  });

  it('renders DevAuthSwitcher and Logout button conditionally and handles busy state', async () => {
    const user = userEvent.setup();
    const onLogout = vi.fn();

    const { rerender } = render(
      <Navbar
        appName="CampusQuest: Jhalwa Edition"
        activeTab="profile"
        role="student"
        onNavigate={vi.fn()}
        onRoleChange={vi.fn()}
        devAuth
        signedIn
        onLogout={onLogout}
      />,
    );

    expect(screen.getByRole('group', { name: 'Development authentication' })).toBeTruthy();
    const logoutBtn = screen.getByRole('button', { name: 'Logout' }) as HTMLButtonElement;
    await user.click(logoutBtn);
    expect(onLogout).toHaveBeenCalledTimes(1);

    rerender(
      <Navbar
        appName="CampusQuest: Jhalwa Edition"
        activeTab="profile"
        role="student"
        onNavigate={vi.fn()}
        onRoleChange={vi.fn()}
        devAuth
        signedIn
        busy
        onLogout={onLogout}
      />,
    );
    expect(logoutBtn.disabled).toBe(true);
  });
});
