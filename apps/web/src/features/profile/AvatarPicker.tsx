import type { KeyboardEvent } from 'react';
import RetroCard from '../../components/RetroCard';
import { getAvatarById, PLAYER_AVATARS } from './avatars';

interface AvatarPickerProps {
  selectedId: string;
  onSelect: (avatarId: string) => void;
}

export default function AvatarPicker({ selectedId, onSelect }: AvatarPickerProps) {
  const activeAvatar = getAvatarById(selectedId);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = PLAYER_AVATARS.length;
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % count;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + count) % count;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = count - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const nextAvatar = PLAYER_AVATARS[nextIndex];
      if (!nextAvatar) return;
      onSelect(nextAvatar.id);
      const container = event.currentTarget.parentElement;
      const nextButton = container?.querySelector<HTMLButtonElement>(
        `button[data-avatar-id="${nextAvatar.id}"]`,
      );
      nextButton?.focus();
    }
  };

  return (
    <RetroCard as="section" aria-labelledby="avatar-picker-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 id="avatar-picker-heading" className="text-ink">
            Choose Your Avatar
          </h3>
          <p className="mt-1 text-sm text-muted">
            Pick your 8-bit campus persona. Your selection saves automatically on this device.
          </p>
        </div>
        <span className="badge text-open-green" aria-live="polite">
          EQUIPPED: {activeAvatar.name}
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label="Campus player avatars"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
      >
        {PLAYER_AVATARS.map((avatar, index) => {
          const isSelected = avatar.id === activeAvatar.id;

          return (
            <button
              key={avatar.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={isSelected ? 0 : -1}
              data-avatar-id={avatar.id}
              onClick={() => onSelect(avatar.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={[
                'group relative flex min-w-0 cursor-pointer flex-col items-center gap-2 border-3 p-3 text-center transition-transform focus-visible:outline-3 focus-visible:outline-offset-4',
                isSelected
                  ? 'border-[var(--on-sunlight)] bg-[var(--sunlight)] text-[var(--on-sunlight)] shadow-[4px_4px_var(--pixel)]'
                  : 'border-[var(--pixel)] bg-[var(--surface)] text-[var(--ink)] shadow-[3px_3px_var(--shadow)] hover:-translate-y-0.5 hover:bg-[var(--card)]',
              ].join(' ')}
            >
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 bg-[var(--on-sunlight)] px-1.5 py-0.5 font-[var(--font-pixel)] text-[0.5rem] leading-none text-[var(--sunlight)]"
                >
                  ON
                </span>
              )}

              <span
                className={[
                  'flex h-16 w-16 items-center justify-center border-2 p-1.5',
                  isSelected
                    ? 'border-[var(--on-sunlight)] bg-[var(--card)]'
                    : 'border-[var(--pixel)] bg-[var(--card)]',
                ].join(' ')}
              >
                <img
                  src={avatar.src}
                  alt={avatar.name}
                  width={48}
                  height={48}
                  className="sprite h-12 w-12 object-contain"
                  style={{ imageRendering: 'pixelated' }}
                />
              </span>

              <span className="font-[var(--font-pixel)] text-[0.6rem] leading-snug">
                {avatar.name}
              </span>
              <span
                className={[
                  'text-xs leading-tight',
                  isSelected ? 'font-semibold text-[var(--on-sunlight)]' : 'text-[var(--muted)]',
                ].join(' ')}
              >
                {avatar.tagline}
              </span>
            </button>
          );
        })}
      </div>
    </RetroCard>
  );
}
