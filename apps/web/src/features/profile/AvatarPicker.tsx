import { useCallback, useEffect, useRef } from 'react';
import RetroCard from '../../components/RetroCard';
import RetroButton from '../../components/RetroButton';
import nova from '../../../../../assets/sprites/avatars/avatar-nova.png';
import aria from '../../../../../assets/sprites/avatars/avatar-aria.png';
import kai from '../../../../../assets/sprites/avatars/avatar-kai.png';
import mira from '../../../../../assets/sprites/avatars/avatar-mira.png';
import dev from '../../../../../assets/sprites/avatars/avatar-dev.png';
import zed from '../../../../../assets/sprites/avatars/avatar-zed.png';

export interface AvatarDef {
  id: string;
  name: string;
  src: string;
}

export const AVATARS: AvatarDef[] = [
  { id: 'nova', name: 'Nova', src: nova },
  { id: 'aria', name: 'Aria', src: aria },
  { id: 'kai', name: 'Kai', src: kai },
  { id: 'mira', name: 'Mira', src: mira },
  { id: 'dev', name: 'Dev', src: dev },
  { id: 'zed', name: 'Zed', src: zed },
];

export const DEFAULT_AVATAR_ID = AVATARS[0]!.id;
export const AVATAR_STORAGE_KEY = 'campusquest-avatar';

export function loadAvatarId(): string {
  try {
    const stored = window.localStorage.getItem(AVATAR_STORAGE_KEY);
    if (stored && AVATARS.some((a) => a.id === stored)) return stored;
  } catch {
    // Storage can be blocked; fall through to default.
  }
  return DEFAULT_AVATAR_ID;
}

export function avatarById(id: string): AvatarDef {
  return AVATARS.find((a) => a.id === id) ?? AVATARS[0]!;
}

interface AvatarPickerProps {
  value: string;
  onChange: (id: string) => void;
}

export default function AvatarPicker({ value, onChange }: AvatarPickerProps) {
  const gridRef = useRef<HTMLDivElement>(null);

  const onGridKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const keys = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'];
      if (!keys.includes(e.key)) return;
      e.preventDefault();
      const idx = AVATARS.findIndex((a) => a.id === value);
      const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
      const next = AVATARS[(idx + delta + AVATARS.length) % AVATARS.length]!;
      onChange(next.id);
      gridRef.current
        ?.querySelector<HTMLButtonElement>(`[data-avatar="${next.id}"]`)
        ?.focus();
    },
    [value, onChange],
  );

  useEffect(() => {
    // Keep the selected avatar visible on small screens.
    gridRef.current
      ?.querySelector<HTMLButtonElement>(`[data-avatar="${value}"]`)
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [value]);

  return (
    <RetroCard>
      <div className="flex items-center justify-between gap-3">
        <h3>Choose Your Avatar</h3>
        <RetroButton
          variant="primary"
          onClick={() => {
            const next =
              AVATARS[(AVATARS.findIndex((a) => a.id === value) + 1) % AVATARS.length]!;
            onChange(next.id);
          }}
        >
          Randomize
        </RetroButton>
      </div>
      <div
        ref={gridRef}
        role="listbox"
        aria-label="Avatar picker"
        onKeyDown={onGridKeyDown}
        className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6"
      >
        {AVATARS.map((avatar) => {
          const selected = avatar.id === value;
          return (
            <button
              key={avatar.id}
              type="button"
              role="option"
              aria-selected={selected}
              aria-label={`Avatar ${avatar.name}`}
              data-avatar={avatar.id}
              onClick={() => onChange(avatar.id)}
              className={`flex flex-col items-center gap-1 rounded border-2 p-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] ${
                selected
                  ? 'border-[var(--gold-xp)] bg-[color-mix(in_srgb,var(--gold-xp)_15%,transparent)]'
                  : 'border-transparent hover:border-[var(--pixel)]'
              }`}
            >
              <img
                src={avatar.src}
                alt=""
                className="sprite h-12 w-12"
                style={{ imageRendering: 'pixelated' }}
                draggable={false}
              />
              <span className="text-[0.625rem] text-muted">{avatar.name}</span>
            </button>
          );
        })}
      </div>
    </RetroCard>
  );
}
