import botTinkerer from '../../../../../assets/sprites/avatars/bot-tinkerer.png';
import campusCyclist from '../../../../../assets/sprites/avatars/campus-cyclist.png';
import chaiScholar from '../../../../../assets/sprites/avatars/chai-scholar.png';
import festCaptain from '../../../../../assets/sprites/avatars/fest-captain.png';
import fresherExplorer from '../../../../../assets/sprites/avatars/fresher-explorer.png';
import nightCoder from '../../../../../assets/sprites/avatars/night-coder.png';

export interface PlayerAvatar {
  readonly id: string;
  readonly name: string;
  readonly tagline: string;
  readonly src: string;
}

export const AVATAR_STORAGE_KEY = 'campusquest.playerAvatarId';

const DEFAULT_AVATAR: PlayerAvatar = {
  id: 'fresher-explorer',
  name: 'Fresher Explorer',
  tagline: 'Cap on, map ready',
  src: fresherExplorer,
};

export const PLAYER_AVATARS: readonly PlayerAvatar[] = [
  DEFAULT_AVATAR,
  {
    id: 'night-coder',
    name: 'Night Coder',
    tagline: 'CC3 late-night shift',
    src: nightCoder,
  },
  {
    id: 'chai-scholar',
    name: 'Chai Scholar',
    tagline: 'Library to Tapri',
    src: chaiScholar,
  },
  {
    id: 'campus-cyclist',
    name: 'Campus Cyclist',
    tagline: 'Fast lane across Jhalwa',
    src: campusCyclist,
  },
  {
    id: 'fest-captain',
    name: 'Fest Captain',
    tagline: 'Effervescence MVP',
    src: festCaptain,
  },
  {
    id: 'bot-tinkerer',
    name: 'Bot Tinkerer',
    tagline: '8-bit campus droid',
    src: botTinkerer,
  },
];

export const DEFAULT_AVATAR_ID = DEFAULT_AVATAR.id;

export function isValidAvatarId(value: unknown): value is string {
  return typeof value === 'string' && PLAYER_AVATARS.some((avatar) => avatar.id === value);
}

export function getAvatarById(id: string): PlayerAvatar {
  return PLAYER_AVATARS.find((avatar) => avatar.id === id) ?? DEFAULT_AVATAR;
}

export function getStoredAvatarId(): string {
  if (typeof window === 'undefined') {
    return DEFAULT_AVATAR_ID;
  }
  try {
    const stored = window.localStorage.getItem(AVATAR_STORAGE_KEY);
    return isValidAvatarId(stored) ? stored : DEFAULT_AVATAR_ID;
  } catch {
    return DEFAULT_AVATAR_ID;
  }
}

export function saveAvatarId(id: string): void {
  if (typeof window === 'undefined' || !isValidAvatarId(id)) {
    return;
  }
  try {
    window.localStorage.setItem(AVATAR_STORAGE_KEY, id);
  } catch {
    // Ignore storage quota or private-mode restrictions gracefully
  }
}
