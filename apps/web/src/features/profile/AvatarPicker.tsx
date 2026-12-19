import type { KeyboardEvent } from 'react';
import campusCaptain from '../../../../../assets/sprites/avatars/campus-captain.png';
import chaiOwl from '../../../../../assets/sprites/avatars/chai-owl.png';
import codeNinja from '../../../../../assets/sprites/avatars/code-ninja.png';
import fresherHoodie from '../../../../../assets/sprites/avatars/fresher-hoodie.png';
import nightCoder from '../../../../../assets/sprites/avatars/night-coder.png';
import pixelScholar from '../../../../../assets/sprites/avatars/pixel-scholar.png';
import RetroCard from '../../components/RetroCard';

export interface AvatarOption {
  id: string;
  name: string;
  title: string;
  src: string;
}

const FALLBACK_AVATAR: AvatarOption = {
  id: 'fresher-hoodie',
  name: 'Fresher',
  title: 'Campus Hoodie',
  src: fresherHoodie,
};

export const AVATARS: readonly AvatarOption[] = [
  FALLBACK_AVATAR,
  { id: 'campus-captain', name: 'Captain', title: 'Varsity Cap', src: campusCaptain },
  { id: 'chai-owl', name: 'Chai Owl', title: 'Late-Night Sipper', src: chaiOwl },
  { id: 'night-coder', name: 'Night Coder', title: 'Lo-Fi Beats', src: nightCoder },
  { id: 'pixel-scholar', name: 'Scholar', title: 'CC3 Regular', src: pixelScholar },
  { id: 'code-ninja', name: 'Code Ninja', title: 'Cyber Headband', src: codeNinja },
] as const;

export const DEFAULT_AVATAR_ID = FALLBACK_AVATAR.id;
export const AVATAR_STORAGE_KEY = 'campusquest:selected-avatar-id';

export function getAvatarById(id: string | null | undefined): AvatarOption {
  return AVATARS.find((avatar) => avatar.id === id) ?? FALLBACK_AVATAR;
}

export function loadStoredAvatarId(): string {
  if (typeof window === 'undefined') {
    return DEFAULT_AVATAR_ID;
  }
  try {
    const raw = window.localStorage.getItem(AVATAR_STORAGE_KEY);
    return getAvatarById(raw).id;
  } catch {
    return DEFAULT_AVATAR_ID;
  }
}

export function saveStoredAvatarId(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    const valid = getAvatarById(id);
    window.localStorage.setItem(AVATAR_STORAGE_KEY, valid.id);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

interface AvatarPickerProps {
  selectedId: string;
  onSelect: (avatarId: string) => void;
}

export default function AvatarPicker({ selectedId, onSelect }: AvatarPickerProps) {
  const activeId = getAvatarById(selectedId).id;

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = AVATARS.findIndex((a) => a.id === activeId);
    if (idx < 0) return;

    let nextIdx = idx;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = (idx + 1) % AVATARS.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = (idx - 1 + AVATARS.length) % AVATARS.length;
    } else {
      return;
    }

    e.preventDefault();
    const nextAvatar = AVATARS[nextIdx];
    if (nextAvatar) {
      onSelect(nextAvatar.id);
    }
  };

  return (
    <RetroCard className="mt-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm text-ink">Choose Your 8-Bit Avatar</h3>
          <p className="mt-1 text-sm text-muted">
            Saved automatically to your explorer profile.
          </p>
        </div>
        <span className="rounded border-2 border-pixel bg-surface px-2.5 py-1 text-xs font-semibold text-gold-xp">
          {getAvatarById(activeId).name}
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label="Choose your 8-bit campus avatar"
        onKeyDown={handleKeyDown}
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6"
      >
        {AVATARS.map((avatar) => {
          const isSelected = avatar.id === activeId;
          return (
            <button
              key={avatar.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={`Select ${avatar.name} avatar`}
              onClick={() => onSelect(avatar.id)}
              className={`flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 p-3 text-center transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] ${
                isSelected
                  ? 'border-gold-xp bg-sky/40 shadow-sm'
                  : 'border-pixel/40 bg-surface hover:border-pixel'
              }`}
            >
              <img
                src={avatar.src}
                alt=""
                width={48}
                height={48}
                style={{ imageRendering: 'pixelated' }}
                className="sprite size-12 shrink-0"
              />
              <span className="text-xs font-bold text-ink">{avatar.name}</span>
              <span className="text-[11px] leading-tight text-muted">{avatar.title}</span>
            </button>
          );
        })}
      </div>
    </RetroCard>
  );
}
