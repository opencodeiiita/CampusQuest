import { RetroButton } from '../../components/RetroButton';
import { RetroCard } from '../../components/RetroCard';

export default function MapPage() {
  return (
    <section className="space-y-5">
      <RetroCard>
        <span className="font-mono-retro cq-badge-open rounded px-2 py-0.5 text-xs font-semibold">
          /map • LIVE
        </span>
        <h2 className="font-pixel mt-3 text-base leading-relaxed sm:text-lg">
          Interactive Campus Map
        </h2>
        <p className="cq-text-muted mt-2 text-sm leading-relaxed">
          Pin-drop navigation for IIIT Allahabad hostels, gates, ATMs, and Jhalwa spots.
        </p>
      </RetroCard>

      <RetroCard title="Map Canvas Ready">
        <div className="flex min-h-40 flex-col items-center justify-center gap-3 text-center">
          <p className="cq-text-muted text-xs leading-relaxed">
            Week 2 map pins, walking routes, and layer filters will mount here.
          </p>
          <RetroButton variant="success" size="sm">
            Center Campus
          </RetroButton>
        </div>
      </RetroCard>
    </section>
  );
}
