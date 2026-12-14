import { APP_NAME } from '@campusquest/shared';
import { useEffect, useState } from 'react';
import Navbar, { type TabId, type ThemeMode, type UserRole } from './components/Navbar';
import AdminPage from './features/admin/AdminPage';
import EatsPage from './features/eats/EatsPage';
import ExplorePage from './features/explore/ExplorePage';
import MapPage from './features/map/MapPage';
import ProfilePage from './features/profile/ProfilePage';

interface AppProps {
  initialPath?: string;
  initialRole?: UserRole;
}

const VALID_TABS: ReadonlySet<string> = new Set<TabId>([
  'explore',
  'map',
  'eats',
  'profile',
  'admin',
]);

function resolveTab(pathname: string, role: UserRole): TabId {
  const segment = pathname.replace(/^\/+|\/+$/g, '').split('/')[0] ?? '';
  if (!VALID_TABS.has(segment)) {
    return 'explore';
  }
  if (segment === 'admin' && role !== 'moderator') {
    return 'explore';
  }
  return segment as TabId;
}

function getBrowserPath(fallback?: string): string {
  if (fallback !== undefined) {
    return fallback;
  }
  if (typeof window !== 'undefined') {
    return window.location.pathname;
  }
  return '/explore';
}

export default function App({ initialPath, initialRole = 'student' }: AppProps) {
  const [role, setRole] = useState<UserRole>(initialRole);
  const [themeMode, setThemeMode] = useState<ThemeMode>('day');
  const [pathname, setPathname] = useState<string>(() => getBrowserPath(initialPath));

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    if (role !== 'moderator' && pathname.startsWith('/admin')) {
      window.history.replaceState(null, '', '/explore');
    }
  }, [pathname, role]);

  const activeTab = resolveTab(pathname, role);

  const navigate = (nextPath: `/${TabId}`) => {
    setPathname(nextPath);
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath);
    }
  };

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    if (nextRole !== 'moderator' && pathname.startsWith('/admin')) {
      navigate('/explore');
    }
  };

  const renderPage = () => {
    switch (activeTab) {
      case 'explore':
        return <ExplorePage />;
      case 'map':
        return <MapPage />;
      case 'eats':
        return <EatsPage />;
      case 'profile':
        return <ProfilePage role={role} />;
      case 'admin':
        return <AdminPage />;
    }
  };

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', themeMode);
    }
  }, [themeMode]);

  return (
    <div className="cq-shell min-h-screen" data-theme={themeMode}>
      <Navbar
        appName={APP_NAME}
        activeTab={activeTab}
        role={role}
        themeMode={themeMode}
        onNavigate={navigate}
        onRoleChange={handleRoleChange}
        onToggleTheme={() => setThemeMode((prev) => (prev === 'day' ? 'night' : 'day'))}
      />

      <main className="mx-auto max-w-5xl px-4 pt-5 pb-24 sm:px-6 md:pb-10">{renderPage()}</main>
    </div>
  );
}
