import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import DialogueBox from './DialogueBox';
import {
  advanceDialogue,
  createDialogueProgress,
  isCurrentLineComplete,
  isDialogueFinished,
  mapDialogueKey,
  tickDialogue,
} from './dialogueState';

describe('dialogueState helpers', () => {
  const firstLine = 'Welcome to Jhalwa!';
  const secondLine = 'Try the kulhad chai before 10 PM.';
  const sampleLines = [firstLine, secondLine];

  it('reveals characters progressively and completes lines cleanly', () => {
    let state = createDialogueProgress(sampleLines, false);
    expect(state).toEqual({ lineIndex: 0, visibleChars: 0 });
    expect(isCurrentLineComplete(sampleLines, state)).toBe(false);
    expect(isDialogueFinished(sampleLines, state)).toBe(false);

    for (let i = 0; i < firstLine.length; i++) {
      state = tickDialogue(sampleLines, state);
    }
    expect(state.visibleChars).toBe(firstLine.length);
    expect(isCurrentLineComplete(sampleLines, state)).toBe(true);
    expect(isDialogueFinished(sampleLines, state)).toBe(false);

    // Extra ticks clamp safely at end of line.
    expect(tickDialogue(sampleLines, state)).toEqual(state);
  });

  it('finishes typing on first advance and moves to next line on second advance', () => {
    const midTyping = { lineIndex: 0, visibleChars: 5 };
    const completedFirst = advanceDialogue(sampleLines, midTyping);
    expect(completedFirst).toEqual({ lineIndex: 0, visibleChars: firstLine.length });

    const movedToSecond = advanceDialogue(sampleLines, completedFirst);
    expect(movedToSecond).toEqual({ lineIndex: 1, visibleChars: 0 });

    const completedFinal = advanceDialogue(sampleLines, movedToSecond);
    expect(completedFinal).toEqual({ lineIndex: 1, visibleChars: secondLine.length });
    expect(isDialogueFinished(sampleLines, completedFinal)).toBe(true);

    // Advancing after the final line is complete remains idempotent.
    expect(advanceDialogue(sampleLines, completedFinal)).toEqual(completedFinal);
  });

  it('handles empty lines array safely without crashing', () => {
    const emptyState = createDialogueProgress([]);
    expect(isCurrentLineComplete([], emptyState)).toBe(true);
    expect(isDialogueFinished([], emptyState)).toBe(true);
    expect(advanceDialogue([], emptyState)).toEqual({ lineIndex: 0, visibleChars: 0 });
  });

  it('maps Escape, Space, and Enter keys while respecting interactive elements', () => {
    expect(mapDialogueKey('Escape', false)).toBe('close');
    expect(mapDialogueKey('Escape', true)).toBe('close');
    expect(mapDialogueKey(' ', false)).toBe('advance');
    expect(mapDialogueKey('Enter', false)).toBe('advance');
    expect(mapDialogueKey(' ', true)).toBeNull();
    expect(mapDialogueKey('Enter', true)).toBeNull();
    expect(mapDialogueKey('Tab', false)).toBeNull();
  });
});

describe('DialogueBox', () => {
  const baseChoices = [
    { label: 'Order Kulhad Chai (₹15)', onSelect: vi.fn() },
    { label: 'Ask About Shortcuts', onSelect: vi.fn() },
  ];

  it('renders speaker metadata, portrait, and Skip control while typing', () => {
    const html = renderToStaticMarkup(
      <DialogueBox
        speakerName="Ramesh Chaiwala"
        speakerTitle="Jhalwa Chauraha"
        portraitUrl="/vendor.png"
        lines={['Fresh ginger chai just boiled!', 'Come back after lab for samosas.']}
        choices={baseChoices}
        onClose={vi.fn()}
      />,
    );

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('Ramesh Chaiwala');
    expect(html).toContain('Jhalwa Chauraha');
    expect(html).toContain('src="/vendor.png"');
    expect(html).toContain('1/2');
    expect(html).toContain('Skip');
    expect(html).not.toContain('Order Kulhad Chai');
    expect(html).not.toContain('Show on Map');
  });

  it('renders choices and quick action links once the final line completes', () => {
    const html = renderToStaticMarkup(
      <DialogueBox
        speakerName="BH1 Night Guard"
        lines={['Canteen stays buzzing till 3:30 AM every night.']}
        choices={baseChoices}
        onClose={vi.fn()}
        instant
      />,
    );

    expect(html).toContain('Canteen stays buzzing till 3:30 AM every night.');
    expect(html).toContain('Order Kulhad Chai (₹15)');
    expect(html).toContain('Ask About Shortcuts');
    expect(html).toContain('Show on Map');
    expect(html).toContain('Rate this Place');
    expect(html).toContain('href="/map"');
    expect(html).not.toContain('Skip');
  });

  it('renders speaker initials fallback when portraitUrl is omitted', () => {
    const html = renderToStaticMarkup(
      <DialogueBox
        speakerName="Campus Senior"
        lines={['Check the library night room during exams.']}
        choices={[]}
        onClose={vi.fn()}
        instant
      />,
    );

    expect(html).toContain('>CS<');
    expect(html).toContain('Show on Map');
    expect(html).toContain('Rate this Place');
  });

  it('supports custom quickActions overrides', () => {
    const html = renderToStaticMarkup(
      <DialogueBox
        speakerName="Stall Guide"
        lines={['Pick an action below.']}
        choices={baseChoices}
        quickActions={[{ label: 'Open Menu', href: '/eats', icon: 'eats' }]}
        onClose={vi.fn()}
        instant
      />,
    );

    expect(html).toContain('Open Menu');
    expect(html).toContain('href="/eats"');
    expect(html).not.toContain('Rate this Place');
  });
});
