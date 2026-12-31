import DevAuthSwitcher from './DevAuthSwitcher';
import { useEffect, useState, type MouseEvent } from 'react';
import compass from '../../../../assets/sprites/quest-compass.png';
import { playSfx } from '../lib/audio';
import MuteToggle from './MuteToggle';
import PixelIcon from './PixelIcon';
import RetroButton from './RetroButton';

export type TabId = 'explore' | 'map' | 'eats' | 'profile' | 'admin';
export type UserRole = 'student' | 'moderator';

export interface NavItem {
  id: TabId;
  label: string;
  path: `/${TabId}`;
  moderatorOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'explore', label: 'Explore', path: '/explore' },
  { id: 'map', label: 'Map', path: '/map' },
  { id: 'eats', label: 'Eats', path: '/eats' },
  { id: 'profile', label: 'Profile', path: '/profile' },
  { id: 'admin', label: 'Admin', path: '/admin', moderatorOnly: true },
];

interface NavbarProps {
  appName: string;
  activeTab: TabId;
  role: UserRole;
  onNavigate: (path: `/${TabId}`) => void;
  onRoleChange: (role: UserRole) => void;
  devAuth?: boolean;
  busy?: boolean;
  signedIn?: boolean;
  onLogout?: () => void;
}

export default function Navbar({
  appName,
  activeTab,
  role,
  onNavigate,
  onRoleChange,
  devAuth = false,
  busy = false,
  signedIn = false,
  onLogout,
}: NavbarProps) {
  const [title, edition] = appName.split(': ');
  const [night, setNight] = useState(
    () => typeof document !== 'undefined' && document.documentElement.dataset.theme === 'night',
  );
  const [filterSearch, setFilterSearch] = useState(
    () => (typeof window !== 'undefined' ? window.location.search : ''),
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const syncSearch = () => setFilterSearch(window.location.search);
    window.addEventListener('campusquest:filters-change', syncSearch);
    window.addEventListener('popstate', syncSearch);
    return () => {
      window.removeEventListener('campusquest:filters-change', syncSearch);
      window.removeEventListener('popstate', syncSearch);
    };
  }, []);

  function toggleTheme() {
    const theme = night ? 'day' : 'night';
    playSfx('click');
    document.documentElement.dataset.theme = theme;
    setNight(!night);
    try {
      localStorage.setItem('campusquest-theme', theme);
    } catch {
      // Storage can be blocked. Switching themes still works for this tab.
    }
  }

  function follow(event: MouseEvent<HTMLAnchorElement>, path: NavItem['path']) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    playSfx('click');
    onNavigate(path);
  }

  return (
    <header className="sticky top-0 z-30 border-b-4 border-pixel bg-card">
      <div className="shell flex flex-wrap items-center justify-between gap-2 py-3 sm:flex-nowrap lg:py-4">
        <a
          href="/explore"
          onClick={(e) => follow(e, '/explore')}
          aria-label={appName}
          className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3"
        >
          <img className="sprite hidden w-8 min-[350px]:block sm:w-12" src={compass} alt="" />
          <h1 className="text-[10px] sm:text-base">
            {title}
            <span className="mt-1 block font-body text-[10px] font-bold tracking-[0.16em] text-muted uppercase sm:text-xs">
              {edition}
            </span>
          </h1>
        </a>

        <nav aria-label="Primary navigation" className="tab-bar">
          {NAV_ITEMS.filter((item) => !item.moderatorOnly || role === 'moderator').map((item) => {
            const href =
              item.id === 'map' || item.id === 'eats' ? `${item.path}${filterSearch}` : item.path;
            return (
              <a
                key={item.id}
                href={href}
                aria-current={activeTab === item.id ? 'page' : undefined}
                onClick={(e) => follow(e, item.path)}
              >
                <PixelIcon name={item.id} />
                {item.label}
              </a>
            );
          })}
        </nav>

        <div
          className={[
            'ml-auto flex flex-wrap items-center justify-end gap-1.5 sm:ml-0 sm:w-auto sm:flex-nowrap sm:gap-4',
            (devAuth || signedIn) && 'w-full',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {devAuth && (
            <DevAuthSwitcher
              role={signedIn ? role : null}
              busy={busy}
              onRoleChange={onRoleChange}
            />
          )}

          {signedIn && (
            <RetroButton
              disabled={busy}
              onClick={onLogout}
              className="px-2 text-xs whitespace-nowrap sm:px-4"
            >
              Logout
            </RetroButton>
          )}
          <MuteToggle />
          <RetroButton
            data-theme-toggle
            aria-label="Night mode"
            aria-pressed={night}
            title={night ? 'Switch to day' : 'Switch to night'}
            className="aspect-square p-0 text-gold-xp"
            onClick={toggleTheme}
          >
            <PixelIcon name={night ? 'sun' : 'moon'} />
          </RetroButton>
        </div>
      </div>
    </header>
  );
}
