import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import DialogueBox from './DialogueBox';

describe('DialogueBox', () => {
  const baseProps = {
    speakerName: 'Professor Oak',
    portraitUrl: '/sprites/professor-oak.png',
    lines: ['Welcome to CampusQuest!', 'Ready for your next quest?'],
    onClose: vi.fn(),
  };

  it('renders an accessible RPG dialogue panel with speaker and portrait', () => {
    const html = renderToStaticMarkup(<DialogueBox {...baseProps} />);

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-label="Dialogue with Professor Oak"');
    expect(html).toContain('Professor Oak');
    expect(html).toContain('alt="Professor Oak portrait"');
    expect(html).toContain('data-testid="dialogue-box"');
  });

  it('starts with the first line and hides choices until the dialogue is complete', () => {
    const html = renderToStaticMarkup(
      <DialogueBox {...baseProps} choices={[{ label: 'Let’s go!', onSelect: vi.fn() }]} />,
    );

    expect(html).toContain('data-testid="dialogue-text"');
    expect(html).not.toContain('data-testid="dialogue-options"');
    expect(html).toContain('SPACE / ENTER to continue');
  });

  it('supports custom quick actions and branching choices in the completed state', () => {
    const html = renderToStaticMarkup(
      <DialogueBox
        {...baseProps}
        lines={['']}
        choices={[{ label: 'Accept quest', onSelect: vi.fn() }]}
        quickActions={[
          { label: 'Show on Map', href: '#map' },
          { label: 'Rate this Place', href: '#rate' },
        ]}
      />,
    );

    expect(html).toContain('Accept quest');
    expect(html).toContain('Show on Map');
    expect(html).toContain('Rate this Place');
    expect(html).toContain('href="#map"');
    expect(html).toContain('href="#rate"');
  });

  it('renders the default quick actions after a completed dialogue', () => {
    const html = renderToStaticMarkup(
      <DialogueBox {...baseProps} lines={['']} />,
    );

    expect(html).toContain('Show on Map');
    expect(html).toContain('Rate this Place');
    expect(html).toContain('href="#map"');
    expect(html).toContain('href="#rate"');
    expect(html).toContain('Choose your response');
  });

  it('provides a close control and handles an empty lines array safely', () => {
    const html = renderToStaticMarkup(
      <DialogueBox {...baseProps} lines={[]} />,
    );

    expect(html).toContain('aria-label="Close dialogue"');
    expect(html).toContain('aria-label="Dialogue with Professor Oak"');
  });
});
