import type { CSSProperties, ReactNode } from 'react';
import '../../styles/retro-states.css';

/* ==========================================================================
   Primitives
   ========================================================================== */

export type RetroSkeletonVariant = 'line' | 'pill' | 'avatar' | 'box';

export interface RetroSkeletonProps {
  /** Shape preset. Defaults to a single text line. */
  variant?: RetroSkeletonVariant;
  /** Override width (number = px, string = any CSS length). */
  width?: number | string;
  /** Override height (number = px, string = any CSS length). */
  height?: number | string;
  /** Render this many identical blocks stacked in a column. */
  count?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * Composable 8-bit skeleton block. Purely decorative (aria-hidden): wrap
 * groups of these in <SkeletonRegion> so assistive tech hears one status.
 */
export function RetroSkeleton({
  variant = 'line',
  width,
  height,
  count = 1,
  className,
  style,
}: RetroSkeletonProps) {
  const blocks = Array.from({ length: Math.max(1, count) });
  const merged: CSSProperties = { width, height, ...style };
  const cls = `rs-block rs-${variant}${className ? ` ${className}` : ''}`;

  if (blocks.length === 1) {
    return <div className={cls} style={merged} aria-hidden="true" />;
  }
  return (
    <div className="rs-stack" aria-hidden="true">
      {blocks.map((_, i) => (
        <div key={i} className={cls} style={merged} />
      ))}
    </div>
  );
}

/** Skeleton wrapper in the NES.css card look (pixel border, no rounding). */
export function RetroSkeletonCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`nes-container rs-card${className ? ` ${className}` : ''}`} aria-hidden="true">
      {children}
    </div>
  );
}

/* ==========================================================================
   Accessible wrapper
   ========================================================================== */

export interface SkeletonRegionProps {
  /** Screen-reader announcement. */
  label?: string;
  className?: string;
  children: ReactNode;
}

/** Announces loading state once to screen readers and marks the area busy. */
export function SkeletonRegion({ label = 'Loading', className, children }: SkeletonRegionProps) {
  return (
    <div
      className={`rs-root${className ? ` ${className}` : ''}`}
      role="status"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="rs-sr-only">{label}</span>
      {children}
    </div>
  );
}

/* ==========================================================================
   View presets
   ========================================================================== */

export interface SkeletonPresetProps {
  label?: string;
  className?: string;
}

/** Map: canvas placeholder with a retro loading label + controls row. */
export function MapSkeleton({ label = 'Loading campus map', className }: SkeletonPresetProps) {
  return (
    <SkeletonRegion label={label} className={className}>
      <div className="rs-stack">
        <div className="rs-block rs-map-canvas" aria-hidden="true">
          <p className="rs-loading-text">
            LOADING MAP<span className="rs-blink">...</span>
          </p>
        </div>
        <div className="rs-row" aria-hidden="true">
          <RetroSkeleton variant="pill" width={96} />
          <RetroSkeleton variant="pill" width={72} />
          <RetroSkeleton variant="pill" width={88} />
          <RetroSkeleton variant="pill" width={64} />
        </div>
      </div>
    </SkeletonRegion>
  );
}

export interface EatsSkeletonProps extends SkeletonPresetProps {
  /** Number of PlaceCard skeletons. */
  cards?: number;
}

/** Eats: list of PlaceCard skeletons (title, category, price, status). */
export function EatsSkeleton({
  cards = 4,
  label = 'Loading food spots',
  className,
}: EatsSkeletonProps) {
  return (
    <SkeletonRegion label={label} className={className}>
      <div className="rs-stack">
        {Array.from({ length: Math.max(1, cards) }).map((_, i) => (
          <RetroSkeletonCard key={i}>
            <div className="rs-place-head">
              <RetroSkeleton variant="line" width="60%" />
              <RetroSkeleton variant="pill" width={64} />
            </div>
            <div className="rs-row">
              <RetroSkeleton variant="pill" width={96} />
              <RetroSkeleton variant="pill" width={56} />
            </div>
          </RetroSkeletonCard>
        ))}
      </div>
    </SkeletonRegion>
  );
}

export interface ProfileSkeletonProps extends SkeletonPresetProps {
  /** Number of quest/badge tiles. */
  badges?: number;
}

/** Profile: avatar/header, XP bar, and a quest/badge grid. */
export function ProfileSkeleton({
  badges = 6,
  label = 'Loading player profile',
  className,
}: ProfileSkeletonProps) {
  return (
    <SkeletonRegion label={label} className={className}>
      <div className="rs-stack">
        <RetroSkeletonCard>
          <div className="rs-profile-head">
            <RetroSkeleton variant="avatar" />
            <div className="rs-grow rs-stack">
              <RetroSkeleton variant="line" width="70%" />
              <RetroSkeleton variant="line" width="45%" />
            </div>
          </div>
          <RetroSkeleton variant="line" height={24} />
        </RetroSkeletonCard>
        <RetroSkeletonCard>
          <div className="rs-badge-grid">
            {Array.from({ length: Math.max(1, badges) }).map((_, i) => (
              <RetroSkeleton key={i} variant="box" />
            ))}
          </div>
        </RetroSkeletonCard>
      </div>
    </SkeletonRegion>
  );
}

export interface LeaderboardSkeletonProps extends SkeletonPresetProps {
  /** Number of ranked rows. */
  rows?: number;
}

/** Leaderboard: rank badge, username bar, XP score per row. */
export function LeaderboardSkeleton({
  rows = 8,
  label = 'Loading leaderboard',
  className,
}: LeaderboardSkeletonProps) {
  return (
    <SkeletonRegion label={label} className={className}>
      <RetroSkeletonCard>
        <div className="rs-stack">
          {Array.from({ length: Math.max(1, rows) }).map((_, i) => (
            <div key={i} className="rs-rank-row">
              <RetroSkeleton variant="pill" width="auto" />
              <RetroSkeleton variant="line" width="auto" />
              <RetroSkeleton variant="line" width="auto" />
            </div>
          ))}
        </div>
      </RetroSkeletonCard>
    </SkeletonRegion>
  );
}

/* ==========================================================================
   One-line switch for Week 2 API hooks:  <RetroSkeletonView view="eats" />
   ========================================================================== */

export type RetroView = 'map' | 'eats' | 'profile' | 'leaderboard';

export interface RetroSkeletonViewProps extends SkeletonPresetProps {
  view: RetroView;
}

export function RetroSkeletonView({ view, ...rest }: RetroSkeletonViewProps) {
  switch (view) {
    case 'map':
      return <MapSkeleton {...rest} />;
    case 'eats':
      return <EatsSkeleton {...rest} />;
    case 'profile':
      return <ProfileSkeleton {...rest} />;
    case 'leaderboard':
      return <LeaderboardSkeleton {...rest} />;
  }
}
