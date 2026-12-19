import campusExplorer from '../../../../../assets/sprites/avatars/campus-explorer.png';
import chaiScholar from '../../../../../assets/sprites/avatars/chai-scholar.png';
import coderHoodie from '../../../../../assets/sprites/avatars/coder-hoodie.png';
import nightOwl from '../../../../../assets/sprites/avatars/night-owl.png';

export interface AvatarOption {
  id: string;
  label: string;
  tagline: string;
  src: string;
}

export const AVATAR_STORAGE_KEY = 'campusquest.profile.avatar';

export const DEFAULT_AVATAR: AvatarOption = {
  id: 'coder-hoodie',
  label: 'Coder Hoodie',
  tagline: 'Lab regular',
  src: coderHoodie,
};

export const AVATARS: readonly AvatarOption[] = [
  DEFAULT_AVATAR,
  {
    id: 'campus-explorer',
    label: 'Campus Explorer',
    tagline: 'Trail scout',
    src: campusExplorer,
  },
  {
    id: 'night-owl',
    label: 'Night Owl',
    tagline: 'Late shift',
    src: nightOwl,
  },
  {
    id: 'chai-scholar',
    label: 'Chai Scholar',
    tagline: 'Canteen pro',
    src: chaiScholar,
  },
];

export const DEFAULT_AVATAR_ID = DEFAULT_AVATAR.id;

export function getAvatarById(id: string | null | undefined): AvatarOption {
  return AVATARS.find((avatar) => avatar.id === id) ?? DEFAULT_AVATAR;
}

export function readSavedAvatarId(storage?: Pick<Storage, 'getItem'> | null): string {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    const saved = store?.getItem(AVATAR_STORAGE_KEY);
    return AVATARS.some((avatar) => avatar.id === saved) ? (saved as string) : DEFAULT_AVATAR_ID;
  } catch {
    return DEFAULT_AVATAR_ID;
  }
}

export function saveAvatarId(id: string, storage?: Pick<Storage, 'setItem'> | null): void {
  if (!AVATARS.some((avatar) => avatar.id === id)) return;
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    store?.setItem(AVATAR_STORAGE_KEY, id);
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}
