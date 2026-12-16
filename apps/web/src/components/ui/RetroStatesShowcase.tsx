import { useState } from 'react';
import { RetroSkeletonView } from './RetroSkeleton';
import type { RetroView } from './RetroSkeleton';
import { RetroEmptyStateView } from './EmptyStateCard';

const VIEWS: readonly RetroView[] = ['map', 'eats', 'profile', 'leaderboard'];

/**
 * Dev-only preview. Mount it on a temporary route (e.g. /dev/retro-states)
 * to inspect every skeleton + empty state without touching live pages.
 */
export default function RetroStatesShowcase() {
  const [view, setView] = useState<RetroView>('map');
  const [mode, setMode] = useState<'loading' | 'empty'>('loading');
  const [clicks, setClicks] = useState(0);

  return (
    <main className="rs-showcase" style={{ maxWidth: 720, margin: '0 auto', padding: 16 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {VIEWS.map((v) => (
          <button
            key={v}
            type="button"
            className={`nes-btn${v === view ? ' is-primary' : ''}`}
            onClick={() => setView(v)}
          >
            {v}
          </button>
        ))}
        <button
          type="button"
          className="nes-btn is-warning"
          onClick={() => setMode(mode === 'loading' ? 'empty' : 'loading')}
        >
          {mode === 'loading' ? 'Show empty' : 'Show loading'}
        </button>
      </div>

      {mode === 'loading' ? (
        <RetroSkeletonView view={view} />
      ) : (
        <>
          <RetroEmptyStateView view={view} onAction={() => setClicks((c) => c + 1)} />
          <p style={{ textAlign: 'center', fontSize: 12 }}>CTA pressed: {clicks}</p>
        </>
      )}
    </main>
  );
}
