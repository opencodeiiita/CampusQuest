import { RetroButton } from '../../components/RetroButton';
import { RetroCard } from '../../components/RetroCard';

export default function EatsPage() {
  return (
    <section className="space-y-5">
      <RetroCard variant="gold">
        <span className="font-mono-retro cq-badge-xp rounded px-2 py-0.5 text-xs font-semibold">
          /eats • FOOD
        </span>
        <h2 className="font-pixel mt-3 text-base leading-relaxed sm:text-lg">
          Campus &amp; Jhalwa Eats
        </h2>
        <p className="cq-text-muted mt-2 text-sm leading-relaxed">
          Canteens, late-night maggi points, and budget-friendly spots rated by students.
        </p>
      </RetroCard>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[
          { name: 'Night Canteen', tag: 'Open Late • On Campus', open: true },
          { name: 'Jhalwa Food Lane', tag: 'Budget Picks • 5 min walk', open: false },
        ].map((spot) => (
          <RetroCard key={spot.name} title={spot.name}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="cq-text-muted text-xs">{spot.tag}</p>
              <span
                className={`font-pixel rounded px-2 py-1 text-[9px] ${
                  spot.open ? 'cq-badge-open' : 'cq-badge-closed'
                }`}
              >
                {spot.open ? 'OPEN' : 'CLOSED'}
              </span>
            </div>
            <div className="mt-3">
              <RetroButton size="sm">Check Menu</RetroButton>
            </div>
          </RetroCard>
        ))}
      </div>
    </section>
  );
}
