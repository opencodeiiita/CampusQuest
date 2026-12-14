import { RetroButton } from '../../components/RetroButton';
import { RetroCard } from '../../components/RetroCard';

export default function AdminPage() {
  return (
    <section className="space-y-5">
      <RetroCard variant="accent">
        <span className="font-pixel rounded bg-[var(--cq-accent)] px-2.5 py-1 text-[10px] text-white">
          /admin • Moderator Only
        </span>
        <h2 className="font-pixel mt-3 text-base leading-relaxed sm:text-lg">Moderator Console</h2>
        <p className="cq-text-muted mt-2 text-sm leading-relaxed">
          Review community location submissions, verify campus updates, and manage quests.
        </p>
      </RetroCard>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <RetroCard title="Pending Spot Approvals">
          <p className="cq-text-muted text-xs leading-relaxed">
            Moderation queue module mounts here.
          </p>
          <div className="mt-3">
            <RetroButton variant="primary" size="sm">
              Review Queue
            </RetroButton>
          </div>
        </RetroCard>
        <RetroCard title="Quest Management">
          <p className="cq-text-muted text-xs leading-relaxed">
            Create and schedule campus challenges.
          </p>
          <div className="mt-3">
            <RetroButton variant="error" size="sm">
              New Quest
            </RetroButton>
          </div>
        </RetroCard>
      </div>
    </section>
  );
}
