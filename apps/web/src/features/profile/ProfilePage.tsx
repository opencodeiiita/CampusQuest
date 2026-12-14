import type { UserRole } from '../../components/Navbar';
import { RetroCard } from '../../components/RetroCard';

interface ProfilePageProps {
  role: UserRole;
}

export default function ProfilePage({ role }: ProfilePageProps) {
  return (
    <section className="space-y-5">
      <RetroCard>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-retro cq-surface-muted rounded px-2 py-0.5 text-xs font-semibold">
            /profile
          </span>
          <span className="font-pixel cq-badge-xp rounded px-2 py-1 text-[10px]">LVL 01</span>
        </div>
        <h2 className="font-pixel mt-3 text-base leading-relaxed sm:text-lg">Explorer Profile</h2>
        <p className="cq-text-muted mt-2 text-sm leading-relaxed">
          Track earned XP, discovered campus pins, and saved food spots.
        </p>
        <div className="cq-surface-muted mt-4 inline-flex items-center gap-2 rounded border-2 border-[var(--cq-border)] px-3 py-1.5 text-xs font-semibold">
          <span>Active Role:</span>
          <span className="font-pixel text-[10px] uppercase text-[var(--cq-accent)]">{role}</span>
        </div>
      </RetroCard>
    </section>
  );
}
