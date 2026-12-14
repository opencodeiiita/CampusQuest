import { RetroButton } from '../../components/RetroButton';
import { RetroCard } from '../../components/RetroCard';

export default function ExplorePage() {
  return (
    <section className="space-y-5">
      <RetroCard variant="accent">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-retro cq-badge-open rounded px-2 py-0.5 text-xs font-semibold">
            /explore • OPEN
          </span>
          <span className="font-pixel cq-badge-xp rounded px-2 py-1 text-[10px]">+20 XP</span>
        </div>
        <h2 className="font-pixel mt-3 text-base leading-relaxed sm:text-lg">
          Explore Jhalwa &amp; IIITA
        </h2>
        <p className="cq-text-muted mt-2 text-sm leading-relaxed">
          Discover campus quests, hidden study corners, and verified local guides.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <RetroButton variant="primary" size="sm">
            Start Quest
          </RetroButton>
          <RetroButton variant="warning" size="sm">
            View Badges
          </RetroButton>
        </div>
      </RetroCard>

      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { title: 'Campus Landmarks', desc: 'CC3, Library, SAC, and academic blocks.' },
          { title: 'Active Quests', desc: 'Weekly scavenger challenges for freshers & seniors.' },
          { title: 'Student Tips', desc: 'Shortcut routes, Wi-Fi zones, and hostel essentials.' },
        ].map((card) => (
          <RetroCard key={card.title} title={card.title}>
            <p className="cq-text-muted text-xs leading-relaxed">{card.desc}</p>
          </RetroCard>
        ))}
      </div>
    </section>
  );
}
