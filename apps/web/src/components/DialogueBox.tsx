import { useCallback, useEffect, useId, useMemo, useRef, useState, type MouseEvent } from 'react';
import PixelIcon from './PixelIcon';
import RetroButton, { type RetroButtonProps } from './RetroButton';
import RetroCard from './RetroCard';
import {
  advanceDialogue,
  createDialogueProgress,
  getActiveLine,
  isCurrentLineComplete,
  isDialogueFinished,
  mapDialogueKey,
  tickDialogue,
} from './dialogueState';

export interface DialogueChoice {
  id?: string;
  label: string;
  onSelect: () => void;
  variant?: RetroButtonProps['variant'];
  disabled?: boolean;
}

export interface DialogueQuickAction {
  id?: string;
  label: string;
  href?: string;
  onClick?: () => void;
  icon?: 'map' | 'pin' | 'eats' | 'explore' | 'arrow';
}

export interface DialogueBoxProps {
  speakerName: string;
  speakerTitle?: string;
  portraitUrl?: string;
  lines: string[];
  choices: DialogueChoice[];
  onClose: () => void;
  onShowOnMap?: () => void;
  onRatePlace?: () => void;
  showOnMapHref?: string;
  ratePlaceHref?: string;
  quickActions?: DialogueQuickAction[];
  typingSpeedMs?: number;
  instant?: boolean;
  className?: string;
}

function getSpeakerInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0];
  if (!first) return 'NPC';
  const second = words[1];
  if (!second) return first.slice(0, 2).toUpperCase();
  return `${first[0] ?? ''}${second[0] ?? ''}`.toUpperCase();
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!target || typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) {
    return false;
  }
  return Boolean(target.closest('button, a, input, select, textarea, [role="button"]'));
}

export default function DialogueBox({
  speakerName,
  speakerTitle,
  portraitUrl,
  lines,
  choices,
  onClose,
  onShowOnMap,
  onRatePlace,
  showOnMapHref = '/map',
  ratePlaceHref = '#rate-place',
  quickActions,
  typingSpeedMs = 24,
  instant = false,
  className,
}: DialogueBoxProps) {
  const titleId = useId();
  const bodyId = useId();
  const dialogRef = useRef<HTMLElement>(null);

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const skipTyping = instant || prefersReducedMotion || typingSpeedMs <= 0;

  const linesKey = useMemo(() => lines.join('\u0000'), [lines]);
  const [progress, setProgress] = useState(() => createDialogueProgress(lines, skipTyping));
  const [portraitFailed, setPortraitFailed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setPrefersReducedMotion(media.matches);
    media.addEventListener?.('change', onChange);
    return () => media.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    setProgress(createDialogueProgress(lines, skipTyping));
    // Reset cleanly when the speaker changes dialogue branches.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linesKey, skipTyping]);

  useEffect(() => {
    setPortraitFailed(false);
  }, [portraitUrl]);

  const activeLine = getActiveLine(lines, progress.lineIndex);
  const lineComplete = isCurrentLineComplete(lines, progress);
  const finished = isDialogueFinished(lines, progress);
  const visibleText = activeLine.slice(0, progress.visibleChars);
  const totalLines = Math.max(lines.length, 1);
  const stepNumber = Math.min(progress.lineIndex + 1, totalLines);

  useEffect(() => {
    if (skipTyping || lineComplete) return;
    const timer = window.setInterval(() => {
      setProgress((prev) => tickDialogue(lines, prev));
    }, typingSpeedMs);
    return () => window.clearInterval(timer);
  }, [lines, lineComplete, skipTyping, typingSpeedMs]);

  const handleAdvance = useCallback(() => {
    setProgress((prev) => advanceDialogue(lines, prev, skipTyping));
  }, [lines, skipTyping]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const action = mapDialogueKey(event.key, isInteractiveTarget(event.target));
      if (!action) return;
      if (action === 'close') {
        event.preventDefault();
        onClose();
        return;
      }
      if (action === 'advance' && !finished) {
        event.preventDefault();
        handleAdvance();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [finished, handleAdvance, onClose]);

  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  const resolvedQuickActions = useMemo<DialogueQuickAction[]>(() => {
    if (quickActions !== undefined) return quickActions;
    return [
      {
        id: 'show-on-map',
        label: 'Show on Map',
        href: showOnMapHref,
        onClick: onShowOnMap,
        icon: 'map',
      },
      {
        id: 'rate-this-place',
        label: 'Rate this Place',
        href: ratePlaceHref,
        onClick: onRatePlace,
        icon: 'pin',
      },
    ];
  }, [onRatePlace, onShowOnMap, quickActions, ratePlaceHref, showOnMapHref]);

  function handleSurfaceClick(event: MouseEvent<HTMLDivElement>) {
    if (isInteractiveTarget(event.target) || finished) return;
    handleAdvance();
  }

  function handleQuickActionClick(
    event: MouseEvent<HTMLAnchorElement>,
    action: DialogueQuickAction,
  ) {
    if (!action.onClick) return;
    if (!action.href || action.href.startsWith('#') || onShowOnMap || onRatePlace) {
      event.preventDefault();
    }
    action.onClick();
  }

  return (
    <div
      className="dialogue-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="dialogue-shell">
        <RetroCard
          ref={dialogRef}
          as="section"
          tabIndex={-1}
          onClick={handleSurfaceClick}
          className={['dialogue-card', className].filter(Boolean).join(' ')}
        >
          <header className="dialogue-header">
            <div className="dialogue-speaker-meta">
              <span id={titleId} className="dialogue-nameplate">
                {speakerName}
              </span>
              {speakerTitle ? <span className="dialogue-role">{speakerTitle}</span> : null}
            </div>
            <div className="dialogue-header-actions">
              <span className="dialogue-counter" aria-label={`Line ${stepNumber} of ${totalLines}`}>
                {stepNumber}/{totalLines}
              </span>
              <button
                type="button"
                className="dialogue-close"
                aria-label="Close dialogue"
                onClick={onClose}
              >
                <svg
                  aria-hidden="true"
                  width="14"
                  height="14"
                  viewBox="0 0 12 12"
                  fill="currentColor"
                >
                  <path d="M0 0h3v2h2v2h2V2h2V0h3v3h-2v2H8v2h2v2h2v3H9v-2H7V8H5v2H3v2H0V9h2V7h2V5H2V3H0z" />
                </svg>
              </button>
            </div>
          </header>

          <div className="dialogue-main">
            <div className="dialogue-portrait" aria-hidden={portraitFailed || !portraitUrl}>
              {portraitUrl && !portraitFailed ? (
                <img
                  src={portraitUrl}
                  alt={speakerName}
                  className="sprite dialogue-portrait-img"
                  onError={() => setPortraitFailed(true)}
                />
              ) : (
                <span className="dialogue-portrait-fallback">
                  {getSpeakerInitials(speakerName)}
                </span>
              )}
            </div>

            <div className="dialogue-body">
              <p id={bodyId} className="dialogue-text" aria-hidden={!lineComplete}>
                <span>{visibleText}</span>
                {!lineComplete ? <span className="dialogue-caret" aria-hidden="true" /> : null}
              </p>
              <span className="sr-only" aria-live="polite">
                {lineComplete ? activeLine : ''}
              </span>

              {!finished ? (
                <div className="dialogue-prompt-row">
                  <span className="dialogue-hint">
                    {lineComplete
                      ? 'Press Space / Enter or click for next line'
                      : 'Press Space / Enter or click to skip'}
                  </span>
                  <button type="button" className="dialogue-advance-btn" onClick={handleAdvance}>
                    {lineComplete ? 'Next ▶' : 'Skip ⏭'}
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          {finished && (choices.length > 0 || resolvedQuickActions.length > 0) ? (
            <footer className="dialogue-footer">
              {choices.length > 0 ? (
                <div className="dialogue-choices" role="group" aria-label="Dialogue choices">
                  {choices.map((choice, index) => (
                    <RetroButton
                      key={choice.id ?? `${choice.label}-${index}`}
                      variant={choice.variant ?? (index === 0 ? 'primary' : 'default')}
                      disabled={choice.disabled}
                      onClick={choice.onSelect}
                      className="dialogue-choice-btn"
                    >
                      <span aria-hidden="true" className="dialogue-choice-marker">
                        ▸
                      </span>
                      {choice.label}
                    </RetroButton>
                  ))}
                </div>
              ) : null}

              {resolvedQuickActions.length > 0 ? (
                <nav className="dialogue-quick-actions" aria-label="Quick actions">
                  {resolvedQuickActions.map((action, index) => (
                    <a
                      key={action.id ?? `${action.label}-${index}`}
                      href={action.href ?? '#'}
                      onClick={(event) => handleQuickActionClick(event, action)}
                      className="dialogue-quick-link"
                    >
                      {action.icon ? <PixelIcon name={action.icon} /> : null}
                      <span>{action.label}</span>
                    </a>
                  ))}
                </nav>
              ) : null}
            </footer>
          ) : null}
        </RetroCard>
      </div>
    </div>
  );
}
