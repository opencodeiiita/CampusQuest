import { useEffect, useId, useRef, useState, type MouseEvent } from 'react';
import PixelIcon from './PixelIcon';
import RetroButton, { type RetroButtonProps } from './RetroButton';
import RetroCard from './RetroCard';
import './DialogueBox.css';

export interface DialogueChoice {
  label: string;
  onSelect: () => void;
  variant?: RetroButtonProps['variant'];
}

export interface DialogueAction {
  label: string;
  icon?: 'explore' | 'map' | 'eats' | 'profile' | 'admin' | 'pin' | 'arrow';
  onClick?: () => void;
  href?: string;
}

export interface DialogueBoxProps {
  speakerName: string;
  speakerRole?: string;
  portraitUrl: string;
  lines: string[];
  choices?: DialogueChoice[];
  actions?: DialogueAction[];
  onClose: () => void;
  typingSpeedMs?: number;
}

export default function DialogueBox({
  speakerName,
  speakerRole,
  portraitUrl,
  lines,
  choices = [],
  actions = [],
  onClose,
  typingSpeedMs = 22,
}: DialogueBoxProps) {
  const titleId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const [lineIndex, setLineIndex] = useState(0);
  const [visibleChars, setVisibleChars] = useState(0);

  const activeLine = lines[lineIndex] ?? '';
  const isLineComplete = visibleChars >= activeLine.length;
  const isLastLine = lineIndex >= lines.length - 1;
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // type out the current line
  useEffect(() => {
    if (lines.length === 0 || isLineComplete) return;

    if (reducedMotion || typingSpeedMs <= 0) {
      setVisibleChars(activeLine.length);
      return;
    }

    const timer = window.setInterval(() => {
      setVisibleChars((chars) => Math.min(chars + 1, activeLine.length));
    }, typingSpeedMs);

    return () => window.clearInterval(timer);
  }, [activeLine, isLineComplete, typingSpeedMs, reducedMotion, lines.length]);

  const handleAdvance = () => {
    if (lines.length === 0) return;

    if (!isLineComplete) {
      setVisibleChars(activeLine.length);
      return;
    }

    if (!isLastLine) {
      setLineIndex(lineIndex + 1);
      setVisibleChars(0);
      return;
    }

    if (choices.length === 0) onClose();
  };

  // space/enter advances the line, escape closes.
  // if a button or link is focused we do nothing so the browser clicks it instead
  useEffect(() => {
    if (lines.length === 0) return;

    boxRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === ' ' || event.key === 'Enter') {
        const tag = (document.activeElement as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'A') return;

        event.preventDefault();
        handleAdvance();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  if (lines.length === 0) return null;

  const handleStageClick = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button, a')) return;
    handleAdvance();
  };

  return (
    <div
      className="dialogue-backdrop fixed inset-0 z-50 flex items-end justify-center px-3 pb-3 sm:px-6 sm:pb-6"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={handleStageClick}
        className="w-full max-w-3xl outline-none"
      >
        <RetroCard as="section" className="dialogue-box p-4 pt-9 sm:p-6 sm:pt-7">
          <div className="dialogue-nameplate">
            <h2 id={titleId} className="font-pixel text-[10px] leading-snug sm:text-xs">
              {speakerName}
            </h2>
            {speakerRole && (
              <span className="font-body text-[11px] font-bold opacity-80 sm:text-xs">
                &middot; {speakerRole}
              </span>
            )}
          </div>

          <div className="mb-2 flex items-center justify-end gap-2">
            <span className="font-pixel text-[9px] text-muted" aria-label="Dialogue line">
              {lineIndex + 1}/{lines.length}
            </span>
            <button
              type="button"
              aria-label="Close dialogue"
              onClick={onClose}
              className="dialogue-close"
            >
              <svg
                aria-hidden="true"
                width="12"
                height="12"
                viewBox="0 0 12 12"
                fill="currentColor"
              >
                <path d="M0 0h3v2h2v2h2V2h2V0h3v3h-2v2H8v2h2v2h2v3H9v-2H7V8H5v2H3v2H0V9h2V7h2V5H2V3H0z" />
              </svg>
            </button>
          </div>

          <div className="flex items-start gap-3 sm:gap-5">
            <div className="dialogue-portrait">
              <img
                src={portraitUrl}
                alt={speakerName}
                className="sprite h-14 w-14 object-contain sm:h-18 sm:w-18"
              />
            </div>

            <div className="min-w-0 flex-1">
              <p
                aria-live="polite"
                className="min-h-[4.75rem] cursor-pointer text-sm leading-relaxed font-medium wrap-anywhere text-ink sm:min-h-[5.25rem] sm:text-base"
              >
                {activeLine.slice(0, visibleChars)}
                {!isLineComplete && (
                  <span
                    aria-hidden="true"
                    className="ml-0.5 inline-block h-4 w-2 bg-ink align-middle"
                  />
                )}
              </p>

              {(!isLineComplete || !isLastLine) && (
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted">
                    {isLineComplete ? 'Click or press Space / Enter' : 'Space / Enter to skip'}
                  </span>
                  <button
                    type="button"
                    onClick={handleAdvance}
                    className="inline-flex cursor-pointer items-center gap-1.5 font-pixel text-[10px] text-gold-xp"
                  >
                    <span>{isLineComplete ? 'Next' : 'Skip'}</span>
                    {isLineComplete && (
                      <span aria-hidden="true" className="dialogue-cursor inline-block">
                        &#9660;
                      </span>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>

          {isLineComplete && isLastLine && (
            <div className="mt-4 space-y-3 border-t-2 border-dashed border-[var(--shadow)] pt-3">
              {choices.length > 0 ? (
                <div role="group" aria-label="Dialogue choices" className="flex flex-wrap gap-2">
                  {choices.map((choice, idx) => (
                    <RetroButton
                      key={`${choice.label}-${idx}`}
                      variant={choice.variant ?? (idx === 0 ? 'primary' : 'default')}
                      onClick={choice.onSelect}
                      className="dialogue-choice m-0 text-[10px] sm:text-xs"
                    >
                      {choice.label}
                    </RetroButton>
                  ))}
                </div>
              ) : (
                <div className="flex justify-end">
                  <RetroButton variant="primary" onClick={onClose} className="m-0 text-xs">
                    Continue &#9660;
                  </RetroButton>
                </div>
              )}

              {actions.length > 0 && (
                <div aria-label="Quick actions" className="flex flex-wrap items-center gap-2 pt-1">
                  {actions.map((action, idx) =>
                    action.href ? (
                      <a
                        key={`${action.label}-${idx}`}
                        href={action.href}
                        onClick={action.onClick}
                        className="dialogue-quick-link"
                      >
                        {action.icon && <PixelIcon name={action.icon} />}
                        <span>{action.label}</span>
                      </a>
                    ) : (
                      <button
                        key={`${action.label}-${idx}`}
                        type="button"
                        onClick={action.onClick}
                        className="dialogue-quick-link"
                      >
                        {action.icon && <PixelIcon name={action.icon} />}
                        <span>{action.label}</span>
                      </button>
                    ),
                  )}
                </div>
              )}
            </div>
          )}
        </RetroCard>
      </div>
    </div>
  );
}
