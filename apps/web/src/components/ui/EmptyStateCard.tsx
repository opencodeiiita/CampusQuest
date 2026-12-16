import type { ReactNode } from 'react';
import PixelIcon from '../PixelIcon';
import RetroButton from '../RetroButton';
import RetroCard, { type RetroCardProps } from '../RetroCard';
import { EMPTY_STATE_PRESETS, type RetroStateView } from './retroStatePresets';

export interface EmptyStateCardProps {
  view?: RetroStateView;
  title?: string;
  description?: string;
  icon?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  variant?: RetroCardProps['variant'];
  className?: string;
}

export function EmptyStateCard({
  view,
  title,
  description,
  icon,
  actionLabel,
  onAction,
  actionHref,
  secondaryActionLabel,
  onSecondaryAction,
  variant,
  className,
}: EmptyStateCardProps) {
  const preset = view ? EMPTY_STATE_PRESETS[view] : undefined;
  const resolvedTitle = title ?? preset?.title ?? 'Nothing here yet';
  const resolvedDescription =
    description ?? preset?.description ?? 'Try adjusting your filters or checking back soon.';
  const resolvedActionLabel = actionLabel ?? preset?.actionLabel;
  const resolvedVariant = variant ?? preset?.variant ?? 'default';
  const resolvedIcon =
    icon ?? (preset ? <PixelIcon name={preset.icon} /> : <PixelIcon name="explore" />);

  const showPrimaryAction = Boolean(resolvedActionLabel && (onAction || actionHref));
  const showSecondaryAction = Boolean(secondaryActionLabel && onSecondaryAction);

  return (
    <RetroCard
      as="section"
      variant={resolvedVariant}
      className={['retro-empty-card', className].filter(Boolean).join(' ')}
    >
      <div className="retro-empty-icon-wrap" aria-hidden="true">
        {resolvedIcon}
      </div>
      <h3 className="retro-empty-title">{resolvedTitle}</h3>
      <p className="retro-empty-description">{resolvedDescription}</p>

      {showPrimaryAction || showSecondaryAction ? (
        <div className="retro-empty-actions">
          {showPrimaryAction && onAction ? (
            <RetroButton variant="primary" onClick={onAction}>
              {resolvedActionLabel}
            </RetroButton>
          ) : null}
          {showPrimaryAction && !onAction && actionHref ? (
            <a href={actionHref} className="nes-btn retro-button is-primary">
              {resolvedActionLabel}
            </a>
          ) : null}
          {showSecondaryAction ? (
            <RetroButton onClick={onSecondaryAction}>{secondaryActionLabel}</RetroButton>
          ) : null}
        </div>
      ) : null}
    </RetroCard>
  );
}

export function MapEmptyState(props: Omit<EmptyStateCardProps, 'view'>) {
  return <EmptyStateCard {...props} view="map" />;
}

export function EatsEmptyState(props: Omit<EmptyStateCardProps, 'view'>) {
  return <EmptyStateCard {...props} view="eats" />;
}

export function ProfileEmptyState(props: Omit<EmptyStateCardProps, 'view'>) {
  return <EmptyStateCard {...props} view="profile" />;
}

export function LeaderboardEmptyState(props: Omit<EmptyStateCardProps, 'view'>) {
  return <EmptyStateCard {...props} view="leaderboard" />;
}

export default EmptyStateCard;
