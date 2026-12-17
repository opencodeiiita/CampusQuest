import { useCallback, useEffect, useMemo, useState } from 'react';
import RetroButton from './RetroButton';

export interface DialogueChoice {
  label: string;
  onSelect: () => void;
}

export interface DialogueAction {
  label: string;
  href: string;
  onSelect?: () => void;
}

export interface DialogueBoxProps {
  speakerName: string;
  portraitUrl: string;
  lines: string[];
  choices?: DialogueChoice[];
  quickActions?: DialogueAction[];
  onClose: () => void;
  typeSpeedMs?: number;
  className?: string;
}

const DEFAULT_ACTIONS: DialogueAction[] = [
  { label: 'Show on Map', href: '#map' },
  { label: 'Rate this Place', href: '#rate' },
];

/**
 * A reusable, keyboard-accessible RPG dialogue panel.
 *
 * Space/Enter completes the current line, then advances once it is complete.
 * Escape closes the panel. Choice buttons remain fully keyboard-operable.
 */
export function DialogueBox({
  speakerName,
  portraitUrl,
  lines,
  choices = [],
  quickActions = DEFAULT_ACTIONS,
  onClose,
  typeSpeedMs = 28,
  className = '',
}: DialogueBoxProps) {
  const safeLines = useMemo(() => lines.length > 0 ? lines : ['...'], [lines]);
  const [lineIndex, setLineIndex] = useState(0);
  const [visibleCharacters, setVisibleCharacters] = useState(0);

  const activeLine = safeLines[Math.min(lineIndex, safeLines.length - 1)] ?? '';
  const isLineComplete = visibleCharacters >= activeLine.length;
  const isLastLine = lineIndex >= safeLines.length - 1;
  const isDialogueComplete = isLastLine && isLineComplete;

  useEffect(() => {
    setLineIndex(0);
    setVisibleCharacters(0);
  }, [lines]);

  useEffect(() => {
    if (isLineComplete) return;

    const timer = window.setInterval(() => {
      setVisibleCharacters((count) => Math.min(count + 1, activeLine.length));
    }, Math.max(8, typeSpeedMs));

    return () => window.clearInterval(timer);
  }, [activeLine, isLineComplete, typeSpeedMs]);

  const advance = useCallback(() => {
    if (!isLineComplete) {
      setVisibleCharacters(activeLine.length);
      return;
    }

    if (!isLastLine) {
      setLineIndex((index) => index + 1);
      setVisibleCharacters(0);
    }
  }, [activeLine.length, isLastLine, isLineComplete]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== ' ' && event.key !== 'Enter') return;

      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest('button, a, input, textarea, select, [contenteditable="true"]')
      ) {
        return;
      }

      event.preventDefault();
      advance();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [advance, onClose]);

  const handleAction = (action: DialogueAction) => {
    action.onSelect?.();
  };

  return (
    <section
      className={`dialogue-box fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-5xl px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 ${className}`.trim()}
      role="dialog"
      aria-modal="true"
      aria-label={`Dialogue with ${speakerName}`}
      data-testid="dialogue-box"
    >
      <div className="nes-container is-rounded with-title relative max-h-[75svh] overflow-y-auto overscroll-contain border-4 border-[var(--pixel)] bg-[var(--card)] p-3 text-[var(--ink)] shadow-[6px_6px_var(--shadow)] sm:max-h-[70svh] sm:p-5">
        <p className="title !mb-0 !bg-[var(--card)] !px-2 !text-[0.65rem] sm:!text-xs">
          {speakerName}
        </p>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialogue"
          className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center border-2 border-[var(--pixel)] bg-[var(--surface)] font-bold hover:bg-[var(--sunlight)] focus-visible:outline-2"
        >
          ×
        </button>

        <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-3 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-5">
          <div className="nes-container is-dark !m-0 !flex aspect-square items-center justify-center !p-1">
            <img
              src={portraitUrl}
              alt={`${speakerName} portrait`}
              className="sprite h-full w-full object-cover"
              loading="eager"
            />
          </div>

          <div className="min-w-0 pr-1">
            <p className="mb-2 font-[var(--font-pixel)] text-[0.55rem] leading-5 text-[var(--gold-xp)] sm:text-xs">
              {speakerName}
            </p>
            <p
              className="min-h-16 whitespace-pre-wrap break-words text-sm leading-6 sm:min-h-20 sm:text-base sm:leading-7"
              aria-live="polite"
              aria-atomic="true"
              data-testid="dialogue-text"
            >
              {activeLine.slice(0, visibleCharacters)}
              {!isLineComplete && (
                <span className="ml-1 inline-block animate-pulse" aria-hidden="true">▌</span>
              )}
            </p>
            <p className="mt-1 text-right text-[0.55rem] text-[var(--muted)] sm:text-xs">
              {isDialogueComplete ? 'Choose your response' : 'SPACE / ENTER to continue'}
            </p>
          </div>
        </div>

        {isDialogueComplete && (
          <div className="mt-4 border-t-2 border-dashed border-[var(--shadow)] pt-3" data-testid="dialogue-options">
            {choices.length > 0 && (
              <div className="mb-3 flex flex-wrap justify-end gap-2" aria-label="Dialogue choices">
                {choices.map((choice, index) => (
                  <RetroButton
                    key={`${choice.label}-${index}`}
                    variant={index === 0 ? 'primary' : 'default'}
                    onClick={choice.onSelect}
                  >
                    {choice.label}
                  </RetroButton>
                ))}
              </div>
            )}

            {quickActions.length > 0 && (
              <nav className="flex flex-wrap justify-end gap-2" aria-label="Quick actions">
                {quickActions.map((action) => (
                  <a
                    key={action.label}
                    href={action.href}
                    onClick={() => handleAction(action)}
                    className="nes-btn !m-1 !text-[0.55rem] sm:!text-xs"
                  >
                    {action.label}
                  </a>
                ))}
              </nav>
            )}
          </div>
        )}

        {!isDialogueComplete && (
          <button
            type="button"
            onClick={advance}
            aria-label={isLineComplete ? 'Next dialogue line' : 'Show full dialogue line'}
            className="absolute bottom-3 right-3 animate-bounce px-2 py-1 text-xs text-[var(--gold-xp)] sm:bottom-5 sm:right-5"
          >
            ▼
          </button>
        )}
      </div>
    </section>
  );
}

export default DialogueBox;
