export interface DialogueProgressState {
  lineIndex: number;
  visibleChars: number;
}

export type DialogueKeyAction = 'advance' | 'close' | null;

/** Creates initial typewriter progress for a dialogue sequence. */
export function createDialogueProgress(
  lines: readonly string[],
  instant = false,
): DialogueProgressState {
  const firstLine = lines[0] ?? '';
  return {
    lineIndex: 0,
    visibleChars: instant ? firstLine.length : 0,
  };
}

/** Clamps line index safely into the available dialogue lines range. */
export function getActiveLine(lines: readonly string[], lineIndex: number): string {
  if (lines.length === 0) return '';
  const clamped = Math.min(Math.max(lineIndex, 0), lines.length - 1);
  return lines[clamped] ?? '';
}

/** Returns whether every character of the active dialogue line is visible. */
export function isCurrentLineComplete(
  lines: readonly string[],
  state: DialogueProgressState,
): boolean {
  const activeLine = getActiveLine(lines, state.lineIndex);
  return state.visibleChars >= activeLine.length;
}

/** Returns whether the final line has finished revealing and choices can be shown. */
export function isDialogueFinished(
  lines: readonly string[],
  state: DialogueProgressState,
): boolean {
  if (lines.length === 0) return true;
  const lastIndex = lines.length - 1;
  return state.lineIndex >= lastIndex && isCurrentLineComplete(lines, state);
}

/** Reveals one more character of the active dialogue line if typing is in progress. */
export function tickDialogue(
  lines: readonly string[],
  state: DialogueProgressState,
): DialogueProgressState {
  const activeLine = getActiveLine(lines, state.lineIndex);
  if (state.visibleChars >= activeLine.length) return state;
  return {
    lineIndex: state.lineIndex,
    visibleChars: state.visibleChars + 1,
  };
}

/**
 * Handles pointer/keyboard progression: completes the active line immediately if
 * still typing, or moves to the next line if another line exists.
 */
export function advanceDialogue(
  lines: readonly string[],
  state: DialogueProgressState,
  instant = false,
): DialogueProgressState {
  if (lines.length === 0) {
    return { lineIndex: 0, visibleChars: 0 };
  }

  const activeLine = getActiveLine(lines, state.lineIndex);
  if (state.visibleChars < activeLine.length) {
    return {
      lineIndex: state.lineIndex,
      visibleChars: activeLine.length,
    };
  }

  if (state.lineIndex < lines.length - 1) {
    const nextIndex = state.lineIndex + 1;
    const nextLine = lines[nextIndex] ?? '';
    return {
      lineIndex: nextIndex,
      visibleChars: instant ? nextLine.length : 0,
    };
  }

  return state;
}

/** Maps Escape/Space/Enter keys to dialogue actions without hijacking buttons or links. */
export function mapDialogueKey(key: string, fromInteractiveChild: boolean): DialogueKeyAction {
  if (key === 'Escape') return 'close';
  if (fromInteractiveChild) return null;
  if (key === ' ' || key === 'Spacebar' || key === 'Enter') return 'advance';
  return null;
}
