import { useCallback, useEffect, useId, useRef, useState, type MouseEvent } from 'react';
import PixelIcon from './PixelIcon';
import RetroButton, { type RetroButtonProps } from './RetroButton';
import RetroCard from './RetroCard';
import './DialogueBox.css';

export interface DialogueChoice {
  id?: string;
  label: string;
  onSelect: () => void;
  variant?: RetroButtonProps['variant'];
}

export interface DialogueAction {
  id?: string;
  label: string;
  icon?: 'explore' | 'map' | 'eats' | 'profile' | 'admin' | 'pin' | 'arrow';
  onClick?: () => void;
  href?: string;
}

export interface DialogueBoxProps {
  /** Controls visibility; defaults to true when mounted conditionally. */
  open?: boolean;
  /** Name displayed in the perched RPG nameplate. */
  speakerName: string;
  /** Optional role or location subtitle shown next to speakerName. */
  speakerRole?: string;
  /** Pixel portrait sprite URL for the speaker. */
  portraitUrl: string;
  /** Accessible alt text for portraitUrl; defaults to speakerName. */
  portraitAlt?: string;
  /** Ordered lines of dialogue revealed via typewriter animation. */
  lines: string[];
  /** Reply options shown once the final line completes. */
  choices?: DialogueChoice[];
  /** Optional quick action links rendered alongside choices on the final line. */
  actions?: DialogueAction[];
  /** Convenience handler that appends a "Show on Map" quick action link. */
  onShowOnMap?: () => void;
  /** Convenience handler that appends a "Rate this Place" quick action link. */
  onRatePlace?: () => void;
  /** Invoked when the player presses Escape, clicks Close, or finishes a choice-free dialogue. */
  onClose: () => void;
  /** Milliseconds per typed character; defaults to 22ms. */
  typingSpeedMs?: number;
  /** Starting line index (helpful for tests/previews). */
  initialLineIndex?: number;
  /** Immediately reveal the active line on initial render (helpful for SSR tests/previews). */
  initialRevealAll?: boolean;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export default function DialogueBox({
  open = true,
  speakerName,
  speakerRole,
  portraitUrl,
  portraitAlt,
  lines,
  choices = [],
  actions = [],
  onShowOnMap,
  onRatePlace,
  onClose,
  typingSpeedMs = 22,
  initialLineIndex = 0,
  initialRevealAll = false,
}: DialogueBoxProps) {
  const titleId = useId();
  const boxRef = useRef<HTMLDivElement>(null);

  const safeInitialIndex =
    lines.length > 0 ? Math.min(Math.max(initialLineIndex, 0), lines.length - 1) : 0;

  const [lineIndex, setLineIndex] = useState(safeInitialIndex);
  const [visibleChars, setVisibleChars] = useState(() => {
    const initialLine = lines[safeInitialIndex] ?? '';
    return initialRevealAll || prefersReducedMotion() ? initialLine.length : 0;
  });

  // Reset dialogue progression when reopened, or when speaker / line script changes.
  const linesKey = lines.join('\u0000');
  const prevStateKeyRef = useRef(`${open}\u0001${speakerName}\u0001${linesKey}`);
  useEffect(() => {
    const nextStateKey = `${open}\u0001${speakerName}\u0001${linesKey}`;
    if (prevStateKeyRef.current === nextStateKey) return;
    prevStateKeyRef.current = nextStateKey;

    if (!open) return;

    const resetIndex =
      lines.length > 0 ? Math.min(Math.max(initialLineIndex, 0), lines.length - 1) : 0;
    const resetLine = lines[resetIndex] ?? '';
    setLineIndex(resetIndex);
    setVisibleChars(initialRevealAll || prefersReducedMotion() ? resetLine.length : 0);
  }, [open, speakerName, lines, linesKey, initialLineIndex, initialRevealAll]);

  const activeLine = lines[lineIndex] ?? '';
  const isLineComplete = visibleChars >= activeLine.length;
  const isLastLine = lineIndex >= lines.length - 1;
  const displayedText = activeLine.slice(0, visibleChars);

  // Typewriter progression for the active line.
  useEffect(() => {
    if (!open || lines.length === 0 || isLineComplete) return;

    if (prefersReducedMotion() || typingSpeedMs <= 0) {
      setVisibleChars(activeLine.length);
      return;
    }

    const timer = window.setInterval(() => {
      setVisibleChars((prev) => {
        if (prev >= activeLine.length) {
          window.clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, typingSpeedMs);

    return () => window.clearInterval(timer);
  }, [open, lines.length, activeLine, isLineComplete, typingSpeedMs]);

  const handleAdvance = useCallback(() => {
    if (lines.length === 0) return;

    if (!isLineComplete) {
      setVisibleChars(activeLine.length);
      return;
    }

    if (!isLastLine) {
      const nextIndex = lineIndex + 1;
      const nextLine = lines[nextIndex] ?? '';
      setLineIndex(nextIndex);
      setVisibleChars(prefersReducedMotion() ? nextLine.length : 0);
      return;
    }

    if (choices.length === 0) {
      onClose();
    }
  }, [lines, isLineComplete, activeLine.length, isLastLine, lineIndex, choices.length, onClose]);

  useEffect(() => {
    if (!open || lines.length === 0) return;

    boxRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === ' ' || event.key === 'Enter') {
        const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
        if (activeTag === 'BUTTON' || activeTag === 'A') {
          return;
        }
        event.preventDefault();
        handleAdvance();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, lines.length, handleAdvance, onClose]);

  if (!open || lines.length === 0) return null;

  const quickActions: DialogueAction[] = [
    ...actions,
    ...(onShowOnMap
      ? [{ id: 'show-on-map', label: 'Show on Map', icon: 'map' as const, onClick: onShowOnMap }]
      : []),
    ...(onRatePlace
      ? [
          {
            id: 'rate-place',
            label: 'Rate this Place',
            icon: 'arrow' as const,
            onClick: onRatePlace,
          },
        ]
      : []),
  ];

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
          {/* Perched RPG Nameplate */}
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

          {/* Top-right progress + Close */}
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

          {/* Portrait + Typewriter Text Row */}
          <div className="flex items-start gap-3 sm:gap-5">
            <div className="dialogue-portrait">
              <img
                src={portraitUrl}
                alt={portraitAlt ?? speakerName}
                className="sprite h-14 w-14 object-contain sm:h-18 sm:w-18"
              />
            </div>

            <div className="min-w-0 flex-1">
              <p
                aria-live="polite"
                className="min-h-[4.75rem] cursor-pointer text-sm leading-relaxed font-medium wrap-anywhere text-ink sm:min-h-[5.25rem] sm:text-base"
              >
                {displayedText}
                {!isLineComplete && (
                  <span
                    aria-hidden="true"
                    className="ml-0.5 inline-block h-4 w-2 bg-ink align-middle"
                  />
                )}
              </p>

              {/* Advance / Skip Indicator */}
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

          {/* Final-Line Choices & Quick Action Links */}
          {isLineComplete && isLastLine && (
            <div className="mt-4 space-y-3 border-t-2 border-dashed border-[var(--shadow)] pt-3">
              {choices.length > 0 ? (
                <div role="group" aria-label="Dialogue choices" className="flex flex-wrap gap-2">
                  {choices.map((choice, idx) => (
                    <RetroButton
                      key={choice.id ?? `${choice.label}-${idx}`}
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

              {quickActions.length > 0 && (
                <div aria-label="Quick actions" className="flex flex-wrap items-center gap-2 pt-1">
                  {quickActions.map((action, idx) =>
                    action.href ? (
                      <a
                        key={action.id ?? `${action.label}-${idx}`}
                        href={action.href}
                        onClick={action.onClick}
                        className="dialogue-quick-link"
                      >
                        {action.icon && <PixelIcon name={action.icon} />}
                        <span>{action.label}</span>
                      </a>
                    ) : (
                      <button
                        key={action.id ?? `${action.label}-${idx}`}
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
