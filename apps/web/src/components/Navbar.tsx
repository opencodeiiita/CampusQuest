export type TabId = 'explore' | 'map' | 'eats' | 'profile' | 'admin';
export type UserRole = 'student' | 'moderator';
export type ThemeMode = 'day' | 'night';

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
  themeMode: ThemeMode;
  onNavigate: (path: `/${TabId}`) => void;
  onRoleChange: (role: UserRole) => void;
  onToggleTheme: () => void;
}

function TabIcon({ id }: { id: TabId }) {
  const cls = 'h-5 w-5 shrink-0';
  switch (id) {
    case 'explore':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={cls}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" />
        </svg>
      );
    case 'map':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={cls}
          aria-hidden="true"
        >
          <path d="M12 21s-6-5.6-6-10a6 6 0 1 1 12 0c0 4.4-6 10-6 10Z" />
          <circle cx="12" cy="11" r="2.2" />
        </svg>
      );
    case 'eats':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={cls}
          aria-hidden="true"
        >
          <path d="M4 3v7a4 4 0 0 0 4 4v7" />
          <path d="M8 3v7" />
          <path d="M16 3v18" />
          <path d="M20 3v6a4 4 0 0 1-4 4" />
        </svg>
      );
    case 'profile':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={cls}
          aria-hidden="true"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M5 20a7 7 0 0 1 14 0" />
        </svg>
      );
    case 'admin':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={cls}
          aria-hidden="true"
        >
          <path d="M12 3 5 6v6c0 5 3.2 8.4 7 9 3.8-.6 7-4 7-9V6l-7-3Z" />
          <path d="m9.5 12 1.8 1.8 3.5-3.8" />
        </svg>
      );
  }
}

export default function Navbar({
  appName,
  activeTab,
  role,
  themeMode,
  onNavigate,
  onRoleChange,
  onToggleTheme,
}: NavbarProps) {
  const visibleItems = NAV_ITEMS.filter((item) => !item.moderatorOnly || role === 'moderator');

  return (
    <>
      <header className="sticky top-0 z-30 border-b-2 border-[var(--cq-border)] cq-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-3 sm:px-6">
          <a
            href="/explore"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/explore');
            }}
            className="flex min-w-0 items-center gap-2.5 text-[var(--cq-text)]"
          >
            <span className="font-pixel flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[var(--cq-border)] bg-[var(--cq-gold-xp)] text-[10px] text-[#1a1300]">
              CQ
            </span>
            <h1 className="font-pixel truncate text-[10px] sm:text-xs">{appName}</h1>
          </a>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1.5 md:flex">
            {visibleItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <a
                  key={item.id}
                  href={item.path}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(item.path);
                  }}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded border-2 px-2 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'border-[var(--cq-border)] bg-[var(--cq-gold-xp)] text-[#1a1300]'
                      : 'border-transparent cq-text-muted hover:border-[var(--cq-border)] hover:text-[var(--cq-text)]'
                  }`}
                >
                  <TabIcon id={item.id} />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${themeMode === 'day' ? 'night' : 'day'} theme`}
              className="font-pixel rounded border-2 border-[var(--cq-border)] cq-surface-muted px-2 py-1 text-[10px]"
            >
              {themeMode === 'day' ? 'NIGHT' : 'DAY'}
            </button>

            <div
              className="flex shrink-0 items-center rounded border-2 border-[var(--cq-border)] cq-surface-muted p-0.5 text-xs"
              role="group"
              aria-label="Active role preview"
            >
              <button
                type="button"
                onClick={() => onRoleChange('student')}
                className={`rounded-sm px-2 py-1 font-semibold transition-colors ${
                  role === 'student'
                    ? 'bg-[var(--cq-surface)] text-[var(--cq-text)]'
                    : 'cq-text-muted'
                }`}
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => onRoleChange('moderator')}
                className={`rounded-sm px-2 py-1 font-semibold transition-colors ${
                  role === 'moderator' ? 'bg-[var(--cq-accent)] text-white' : 'cq-text-muted'
                }`}
              >
                Mod
              </button>
            </div>
          </div>
        </div>
      </header>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-[var(--cq-border)] cq-surface md:hidden"
      >
        <div
          className={`mx-auto grid max-w-md ${
            visibleItems.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
          }`}
        >
          {visibleItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <a
                key={item.id}
                href={item.path}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.path);
                }}
                className={`flex min-w-0 flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px] font-semibold transition-colors ${
                  isActive ? 'text-[var(--cq-accent)]' : 'cq-text-muted'
                }`}
              >
                <TabIcon id={item.id} />
                <span className="truncate">{item.label}</span>
              </a>
            );
          })}
        </div>
      </nav>
    </>
  );
}
