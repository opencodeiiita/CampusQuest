export type RetroStateView = 'map' | 'eats' | 'profile' | 'leaderboard';

export interface EmptyStatePresetConfig {
  title: string;
  description: string;
  actionLabel: string;
  icon: 'map' | 'eats' | 'explore' | 'admin';
  variant: 'default' | 'primary' | 'warning';
}

export const EMPTY_STATE_PRESETS: Record<RetroStateView, EmptyStatePresetConfig> = {
  map: {
    title: 'No campus pins match',
    description:
      'Try clearing active category filters or panning across Jhalwa to find hostels, gates, and late-night stops.',
    actionLabel: 'Reset Filters',
    icon: 'map',
    variant: 'primary',
  },
  eats: {
    title: 'No food spots found',
    description:
      'Nothing matches that search right now. Reset your filters to browse every IIITA canteen and Jhalwa stall.',
    actionLabel: 'Reset Filters',
    icon: 'eats',
    variant: 'warning',
  },
  profile: {
    title: 'No quests unlocked yet',
    description:
      'Explore campus landmarks or rate a night canteen to earn your first Campus XP and trophy badge.',
    actionLabel: 'Explore Map',
    icon: 'explore',
    variant: 'default',
  },
  leaderboard: {
    title: 'Rankings not tallied yet',
    description:
      'Explorers are still warming up for this round. Check back shortly or retry to load fresh XP standings.',
    actionLabel: 'Retry',
    icon: 'admin',
    variant: 'default',
  },
};

export const SKELETON_LOADING_LABELS: Record<RetroStateView, string> = {
  map: 'Loading interactive IIITA campus map…',
  eats: 'Loading campus eats and night canteens…',
  profile: 'Loading explorer profile and quest progress…',
  leaderboard: 'Loading CampusQuest leaderboard rankings…',
};
