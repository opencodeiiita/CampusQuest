import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import EmptyStateCard, {
  EatsEmptyState,
  LeaderboardEmptyState,
  MapEmptyState,
  ProfileEmptyState,
} from './EmptyStateCard';
import RetroSkeleton, {
  EatsSkeleton,
  LeaderboardSkeleton,
  MapSkeleton,
  ProfileSkeleton,
  SkeletonBadge,
  SkeletonBox,
  SkeletonCard,
  SkeletonLine,
} from './RetroSkeleton';

describe('RetroSkeleton', () => {
  it('renders base skeleton primitives and accessible loading container', () => {
    const html = renderToStaticMarkup(
      <RetroSkeleton label="Fetching campus spots">
        <SkeletonCard>
          <SkeletonBox size="md" />
          <SkeletonBadge width="5rem" />
          <SkeletonLine width="80%" />
        </SkeletonCard>
      </RetroSkeleton>,
    );

    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('Fetching campus spots');
    expect(html).toContain('retro-skeleton-box--md');
    expect(html).toContain('retro-skeleton-badge');
    expect(html).toContain('retro-skeleton-line');
  });

  it('renders presets for Map, Eats, Profile, and Leaderboard views', () => {
    const mapHtml = renderToStaticMarkup(<RetroSkeleton view="map" />);
    expect(mapHtml).toContain('LOADING JHALWA MAP...');
    expect(mapHtml).toContain('retro-skeleton-map-canvas');

    const eatsHtml = renderToStaticMarkup(<EatsSkeleton count={3} />);
    expect(eatsHtml.match(/<li/g)).toHaveLength(3);

    const profileHtml = renderToStaticMarkup(<ProfileSkeleton badgesCount={4} />);
    expect(profileHtml).toContain('retro-skeleton-xp-track');
    expect(profileHtml.match(/retro-skeleton-box--sm/g)).toHaveLength(4);

    const boardHtml = renderToStaticMarkup(<LeaderboardSkeleton rows={6} />);
    expect(boardHtml.match(/retro-skeleton-rank-row/g)).toHaveLength(6);
  });

  it('supports view preset shortcuts via MapSkeleton and RetroSkeleton', () => {
    expect(renderToStaticMarkup(<MapSkeleton label="Custom map load" />)).toContain(
      'Custom map load',
    );
    expect(
      renderToStaticMarkup(<RetroSkeleton view="eats" count={2} />).match(/<li/g),
    ).toHaveLength(2);
    expect(renderToStaticMarkup(<RetroSkeleton view="profile" />)).toContain(
      'Loading explorer profile',
    );
    expect(renderToStaticMarkup(<RetroSkeleton view="leaderboard" rows={2} />)).toContain(
      'Loading CampusQuest leaderboard',
    );
  });
});

describe('EmptyStateCard', () => {
  it('renders tailored IIITA/CampusQuest presets across all four views', () => {
    const mapHtml = renderToStaticMarkup(<MapEmptyState onAction={vi.fn()} />);
    expect(mapHtml).toContain('nes-container');
    expect(mapHtml).toContain('nes-btn');
    expect(mapHtml).toContain('No campus pins match');
    expect(mapHtml).toContain('Reset Filters');

    const eatsHtml = renderToStaticMarkup(<EatsEmptyState onAction={vi.fn()} />);
    expect(eatsHtml).toContain('No food spots found');
    expect(eatsHtml).toContain('Reset Filters');

    const profileHtml = renderToStaticMarkup(<ProfileEmptyState actionHref="/map" />);
    expect(profileHtml).toContain('No quests unlocked yet');
    expect(profileHtml).toContain('href="/map"');
    expect(profileHtml).toContain('Explore Map');

    const boardHtml = renderToStaticMarkup(<LeaderboardEmptyState onAction={vi.fn()} />);
    expect(boardHtml).toContain('Rankings not tallied yet');
    expect(boardHtml).toContain('Retry');
  });

  it('supports custom copy, custom icons, and optional secondary action', () => {
    const html = renderToStaticMarkup(
      <EmptyStateCard
        title="No night canteens open"
        description="Check back after 6 PM IST."
        icon={<span>🌙</span>}
        actionLabel="View All Spots"
        onAction={vi.fn()}
        secondaryActionLabel="Open Map"
        onSecondaryAction={vi.fn()}
      />,
    );

    expect(html).toContain('No night canteens open');
    expect(html).toContain('Check back after 6 PM IST.');
    expect(html).toContain('🌙');
    expect(html).toContain('View All Spots');
    expect(html).toContain('Open Map');
  });
});
