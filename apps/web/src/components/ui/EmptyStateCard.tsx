import { useId } from 'react';
import type { ReactNode } from 'react';
import '../../styles/retro-states.css';

/* ==========================================================================
   Pixel icons (8x8 grids rendered as crisp SVG rects)
   '#' = ink, 'o' = accent colour, '.' = empty
   ========================================================================== */

export type PixelIconName = 'pin' | 'bowl' | 'star' | 'trophy';

const PIXEL_ART: Record<PixelIconName, readonly string[]> = {
  pin: [
    '..####..',
    '.#oooo#.',
    '#oo##oo#',
    '#oo##oo#',
    '.#oooo#.',
    '..#oo#..',
    '...##...',
    '...#....',
  ],
  bowl: [
    '...#.#..',
    '..#.#...',
    '........',
    '########',
    '#oooooo#',
    '.#oooo#.',
    '..####..',
    '........',
  ],
  star: [
    '...##...',
    '...##...',
    '########',
    '.#oooo#.',
    '..#oo#..',
    '..#oo#..',
    '.##..##.',
    '.#....#.',
  ],
  trophy: [
    '########',
    '#oooooo#',
    '.#oooo#.',
    '..#oo#..',
    '...##...',
    '...##...',
    '..####..',
    '.######.',
  ],
};

export interface PixelIconProps {
  name: PixelIconName;
  className?: string;
}

/** Decorative 8-bit icon. Always aria-hidden; pair with a real title. */
export function PixelIcon({ name, className }: PixelIconProps) {
  const rects: ReactNode[] = [];
  PIXEL_ART[name].forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell === '.') return;
      rects.push(
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width={1}
          height={1}
          className={cell === 'o' ? 'rs-icon-accent' : undefined}
        />,
      );
    });
  });
  return (
    <svg
      className={`rs-icon${className ? ` ${className}` : ''}`}
      viewBox="0 0 8 8"
      aria-hidden="true"
      focusable="false"
    >
      {rects}
    </svg>
  );
}

/* ==========================================================================
   EmptyStateCard
   ========================================================================== */

export type EmptyStateButtonVariant = 'default' | 'primary' | 'success' | 'warning' | 'error';

export interface EmptyStateCardProps {
  /** Retro headline. */
  title: string;
  /** Short supporting copy. */
  description?: ReactNode;
  /** Icon slot: pass <PixelIcon/>, an emoji, or any node. */
  icon?: ReactNode;
  /** CTA label, e.g. "Reset Filters". The button renders only when both
   *  actionLabel and onAction are provided. */
  actionLabel?: string;
  onAction?: () => void;
  /** NES.css button colour. */
  actionVariant?: EmptyStateButtonVariant;
  className?: string;
}

export function EmptyStateCard({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  actionVariant = 'primary',
  className,
}: EmptyStateCardProps) {
  const titleId = useId();
  const btnClass = actionVariant === 'default' ? 'nes-btn' : `nes-btn is-${actionVariant}`;

  return (
    <section className={`rs-root${className ? ` ${className}` : ''}`} aria-labelledby={titleId}>
      <div className="nes-container rs-empty">
        <div className="rs-empty-inner">
          {icon}
          <h2 id={titleId} className="rs-empty-title">
            {title}
          </h2>
          {description ? <p className="rs-empty-desc">{description}</p> : null}
          {actionLabel && onAction ? (
            <button type="button" className={btnClass} onClick={onAction}>
              {actionLabel}
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/* ==========================================================================
   View presets (campus-flavoured copy). All text and the CTA are overridable.
   ========================================================================== */

export interface EmptyStatePresetProps {
  /** Fires when the CTA is pressed. Omit to hide the button. */
  onAction?: () => void;
  title?: string;
  description?: ReactNode;
  actionLabel?: string;
  className?: string;
}

export function MapEmptyState({
  title = 'No pins in range',
  description = 'No quest spots match your active filters. The campus is bigger than this!',
  actionLabel = 'Reset Filters',
  ...rest
}: EmptyStatePresetProps) {
  return (
    <EmptyStateCard
      icon={<PixelIcon name="pin" />}
      title={title}
      description={description}
      actionLabel={actionLabel}
      actionVariant="warning"
      {...rest}
    />
  );
}

export function EatsEmptyState({
  title = "Canteen's quiet...",
  description = 'No food spots found for this search. Try another craving or clear your filters.',
  actionLabel = 'Clear Search',
  ...rest
}: EmptyStatePresetProps) {
  return (
    <EmptyStateCard
      icon={<PixelIcon name="bowl" />}
      title={title}
      description={description}
      actionLabel={actionLabel}
      actionVariant="primary"
      {...rest}
    />
  );
}

export function ProfileEmptyState({
  title = 'No quests yet',
  description = 'Your badge shelf is empty. Explore the campus to unlock your first achievement!',
  actionLabel = 'Explore Map',
  ...rest
}: EmptyStatePresetProps) {
  return (
    <EmptyStateCard
      icon={<PixelIcon name="star" />}
      title={title}
      description={description}
      actionLabel={actionLabel}
      actionVariant="success"
      {...rest}
    />
  );
}

export function LeaderboardEmptyState({
  title = 'No rankings yet',
  description = 'Nobody has claimed XP this season. Be the first name on the board!',
  actionLabel = 'Start a Quest',
  ...rest
}: EmptyStatePresetProps) {
  return (
    <EmptyStateCard
      icon={<PixelIcon name="trophy" />}
      title={title}
      description={description}
      actionLabel={actionLabel}
      actionVariant="error"
      {...rest}
    />
  );
}

/* One-line switch for Week 2:  <RetroEmptyStateView view="eats" onAction={...} /> */

export type RetroEmptyView = 'map' | 'eats' | 'profile' | 'leaderboard';

export interface RetroEmptyStateViewProps extends EmptyStatePresetProps {
  view: RetroEmptyView;
}

export function RetroEmptyStateView({ view, ...rest }: RetroEmptyStateViewProps) {
  switch (view) {
    case 'map':
      return <MapEmptyState {...rest} />;
    case 'eats':
      return <EatsEmptyState {...rest} />;
    case 'profile':
      return <ProfileEmptyState {...rest} />;
    case 'leaderboard':
      return <LeaderboardEmptyState {...rest} />;
  }
}
