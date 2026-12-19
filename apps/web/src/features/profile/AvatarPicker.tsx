import { useRef, type KeyboardEvent } from 'react';
import RetroCard from '../../components/RetroCard';
import { AVATARS } from './avatars';

interface AvatarPickerProps {
  selectedId: string;
  onSelect: (id: string) => void;
}

export default function AvatarPicker({ selectedId, onSelect }: AvatarPickerProps) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLButtonElement>) {
    let nextIndex = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % AVATARS.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + AVATARS.length) % AVATARS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = AVATARS.length - 1;
    }
    if (nextIndex === -1) return;

    const target = AVATARS[nextIndex];
    if (!target) return;

    event.preventDefault();
    onSelect(target.id);
    buttonRefs.current[nextIndex]?.focus();
  }

  return (
    <RetroCard as="section" className="mb-6" aria-labelledby="avatar-picker-heading">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 id="avatar-picker-heading" className="text-xs sm:text-sm">
            Choose Your 8-Bit Avatar
          </h3>
          <p className="mt-1 text-sm text-muted">
            Saved locally on this device for your explorer badge.
          </p>
        </div>
        <span className="badge text-gold-xp">4 STARTER SPRITES</span>
      </div>

      <div
        role="radiogroup"
        aria-labelledby="avatar-picker-heading"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {AVATARS.map((avatar, index) => {
          const isSelected = avatar.id === selectedId;
          return (
            <button
              key={avatar.id}
              ref={(el) => {
                buttonRefs.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={`${avatar.label} - ${avatar.tagline}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onSelect(avatar.id)}
              onKeyDown={(event) => handleKeyDown(index, event)}
              className={[
                'flex cursor-pointer flex-col items-center gap-2 border-3 p-3 text-center transition-transform',
                'bg-[var(--surface)] text-[var(--ink)] hover:-translate-y-0.5',
                isSelected
                  ? 'border-[var(--focus)] shadow-[4px_4px_0_var(--focus)]'
                  : 'border-[var(--pixel)] shadow-[3px_3px_0_var(--shadow)]',
              ].join(' ')}
            >
              <div className="grid h-16 w-16 place-items-center border-2 border-[var(--pixel)] bg-[var(--card)]">
                <img
                  className="sprite h-12 w-12"
                  src={avatar.src}
                  alt={avatar.label}
                  width={16}
                  height={16}
                />
              </div>
              <span className="font-[family-name:var(--font-pixel)] text-[10px] leading-snug">
                {avatar.label}
              </span>
              <span className="text-xs text-muted">{avatar.tagline}</span>
              {isSelected ? (
                <span className="badge text-open-green">EQUIPPED</span>
              ) : (
                <span className="text-[11px] text-muted">Select</span>
              )}
            </button>
          );
        })}
      </div>
    </RetroCard>
  );
}
