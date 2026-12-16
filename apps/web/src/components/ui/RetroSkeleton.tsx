import type { CSSProperties, ReactNode } from 'react';
import PixelIcon from '../PixelIcon';
import RetroCard from '../RetroCard';
import { SKELETON_LOADING_LABELS, type RetroStateView } from './retroStatePresets';

export interface SkeletonLineProps {
  width?: string;
  height?: string;
  tone?: 'muted' | 'accent';
  className?: string;
}

export function SkeletonLine({
  width = '100%',
  height = '0.9rem',
  tone = 'muted',
  className,
}: SkeletonLineProps) {
  const style: CSSProperties = { width, height };
  return (
    <span
      aria-hidden="true"
      style={style}
      className={[
        'retro-skeleton-block retro-skeleton-line',
        tone === 'accent' && 'retro-skeleton-block--accent',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    />
  );
}

export interface SkeletonBadgeProps {
  width?: string;
  tone?: 'muted' | 'accent';
  className?: string;
}

export function SkeletonBadge({ width = '5rem', tone = 'accent', className }: SkeletonBadgeProps) {
  return (
    <span
      aria-hidden="true"
      style={{ width }}
      className={[
        'retro-skeleton-block retro-skeleton-badge',
        tone === 'accent' && 'retro-skeleton-block--accent',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    />
  );
}

export interface SkeletonBoxProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'muted' | 'accent';
  className?: string;
  children?: ReactNode;
}

export function SkeletonBox({
  size = 'md',
  tone = 'muted',
  className,
  children,
}: SkeletonBoxProps) {
  return (
    <div
      aria-hidden="true"
      className={[
        'retro-skeleton-block retro-skeleton-box',
        `retro-skeleton-box--${size}`,
        tone === 'accent' && 'retro-skeleton-block--accent',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  );
}

export interface SkeletonCardProps {
  className?: string;
  children: ReactNode;
}

export function SkeletonCard({ className, children }: SkeletonCardProps) {
  return (
    <RetroCard as="div" className={className}>
      {children}
    </RetroCard>
  );
}

export interface MapSkeletonProps {
  label?: string;
  className?: string;
}

export function MapSkeleton({ label = SKELETON_LOADING_LABELS.map, className }: MapSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      className={['retro-skeleton-group', className].filter(Boolean).join(' ')}
    >
      <span className="sr-only">{label}</span>
      <RetroCard className="p-3 sm:p-4">
        <div className="retro-skeleton-map-canvas">
          <div className="retro-skeleton-map-top">
            <div className="flex flex-wrap gap-2">
              <SkeletonBadge width="5.5rem" />
              <SkeletonBadge width="4.5rem" tone="muted" />
              <SkeletonBadge width="6rem" tone="muted" />
            </div>
            <div className="retro-skeleton-map-controls">
              <SkeletonBox size="sm" />
              <SkeletonBox size="sm" />
            </div>
          </div>

          <div className="retro-skeleton-map-status">
            <PixelIcon name="map" />
            <span>LOADING JHALWA MAP...</span>
          </div>

          <div className="retro-skeleton-map-bottom">
            <SkeletonLine width="46%" height="0.85rem" />
            <div className="flex gap-2">
              <SkeletonBadge width="6.5rem" />
              <SkeletonBadge width="5rem" tone="muted" />
            </div>
          </div>
        </div>
      </RetroCard>
    </div>
  );
}

export interface EatsSkeletonProps {
  count?: number;
  label?: string;
  className?: string;
}

export function EatsSkeleton({
  count = 4,
  label = SKELETON_LOADING_LABELS.eats,
  className,
}: EatsSkeletonProps) {
  const safeCount = Math.max(1, count);
  return (
    <div
      role="status"
      aria-busy="true"
      className={['retro-skeleton-group', className].filter(Boolean).join(' ')}
    >
      <span className="sr-only">{label}</span>
      <ul className="grid gap-4 md:grid-cols-2 lg:gap-5" aria-hidden="true">
        {Array.from({ length: safeCount }, (_, index) => (
          <li key={index}>
            <SkeletonCard className="flex items-center gap-3 p-3 lg:gap-4 lg:p-4">
              <SkeletonBox size="md" />
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="flex flex-wrap gap-2">
                  <SkeletonBadge width="4.5rem" />
                  <SkeletonBadge width="3.75rem" tone="muted" />
                </div>
                <SkeletonLine width="78%" height="1.05rem" />
                <div className="flex items-center justify-between gap-3">
                  <SkeletonLine width="42%" height="0.8rem" />
                  <SkeletonLine width="24%" height="0.8rem" />
                </div>
              </div>
            </SkeletonCard>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface ProfileSkeletonProps {
  label?: string;
  badgesCount?: number;
  className?: string;
}

export function ProfileSkeleton({
  label = SKELETON_LOADING_LABELS.profile,
  badgesCount = 3,
  className,
}: ProfileSkeletonProps) {
  const safeBadges = Math.max(1, badgesCount);
  return (
    <div
      role="status"
      aria-busy="true"
      className={['retro-skeleton-group', className].filter(Boolean).join(' ')}
    >
      <span className="sr-only">{label}</span>
      <SkeletonCard className="space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <SkeletonBox size="lg" />
          <div className="min-w-0 flex-1 space-y-2.5">
            <SkeletonLine width="52%" height="1.15rem" />
            <SkeletonLine width="34%" height="0.8rem" />
            <div className="flex flex-wrap gap-2">
              <SkeletonBadge width="5.25rem" />
              <SkeletonBadge width="6.25rem" tone="muted" />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <SkeletonLine width="28%" height="0.75rem" />
            <SkeletonLine width="18%" height="0.75rem" />
          </div>
          <div className="retro-skeleton-xp-track">
            <div className="retro-skeleton-block retro-skeleton-block--accent retro-skeleton-xp-fill" />
          </div>
        </div>
      </SkeletonCard>

      <div className="grid gap-3 sm:grid-cols-3" aria-hidden="true">
        {Array.from({ length: safeBadges }, (_, index) => (
          <SkeletonCard key={index} className="space-y-2.5 p-3">
            <div className="flex items-center gap-3">
              <SkeletonBox size="sm" tone="accent" />
              <SkeletonLine width="65%" height="0.9rem" />
            </div>
            <SkeletonLine width="90%" height="0.75rem" />
          </SkeletonCard>
        ))}
      </div>
    </div>
  );
}

export interface LeaderboardSkeletonProps {
  rows?: number;
  label?: string;
  className?: string;
}

export function LeaderboardSkeleton({
  rows = 5,
  label = SKELETON_LOADING_LABELS.leaderboard,
  className,
}: LeaderboardSkeletonProps) {
  const safeRows = Math.max(1, rows);
  return (
    <div
      role="status"
      aria-busy="true"
      className={['retro-skeleton-group', className].filter(Boolean).join(' ')}
    >
      <span className="sr-only">{label}</span>
      <SkeletonCard className="space-y-3">
        <div className="flex items-center justify-between gap-3 border-b-2 border-dashed border-shadow pb-3">
          <SkeletonLine width="42%" height="1rem" />
          <SkeletonBadge width="4.5rem" />
        </div>
        <ol className="space-y-2.5" aria-hidden="true">
          {Array.from({ length: safeRows }, (_, index) => (
            <li key={index} className="retro-skeleton-rank-row">
              <SkeletonBadge width="2.75rem" tone={index < 3 ? 'accent' : 'muted'} />
              <SkeletonBox size="sm" />
              <div className="min-w-0 space-y-1.5">
                <SkeletonLine width="64%" height="0.9rem" />
                <SkeletonLine width="38%" height="0.7rem" />
              </div>
              <SkeletonBadge width="4.25rem" tone="accent" />
            </li>
          ))}
        </ol>
      </SkeletonCard>
    </div>
  );
}

export interface RetroSkeletonProps {
  view?: RetroStateView;
  count?: number;
  rows?: number;
  label?: string;
  className?: string;
  children?: ReactNode;
}

export default function RetroSkeleton({
  view,
  count,
  rows,
  label,
  className,
  children,
}: RetroSkeletonProps) {
  if (view === 'map') return <MapSkeleton label={label} className={className} />;
  if (view === 'eats') return <EatsSkeleton count={count} label={label} className={className} />;
  if (view === 'profile') return <ProfileSkeleton label={label} className={className} />;
  if (view === 'leaderboard') {
    return <LeaderboardSkeleton rows={rows} label={label} className={className} />;
  }

  return (
    <div
      role="status"
      aria-busy="true"
      className={['retro-skeleton-group', className].filter(Boolean).join(' ')}
    >
      <span className="sr-only">{label ?? 'Loading content…'}</span>
      {children ?? (
        <SkeletonCard className="space-y-3">
          <SkeletonLine width="55%" height="1rem" />
          <SkeletonLine width="92%" />
          <SkeletonLine width="75%" />
        </SkeletonCard>
      )}
    </div>
  );
}
