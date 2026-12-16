import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import DialogueBox from './DialogueBox';

describe('DialogueBox', () => {
  it('renders nothing when there are no lines', () => {
    expect(
      renderToStaticMarkup(
        <DialogueBox speakerName="Rohan" portraitUrl="/npc.png" lines={[]} onClose={() => {}} />,
      ),
    ).toBe('');
  });

  it('shows the speaker, portrait and skip hint on the first line', () => {
    const html = renderToStaticMarkup(
      <DialogueBox
        speakerName="Rohan"
        speakerRole="Night Canteen"
        portraitUrl="/npc.png"
        lines={['first line', 'second line']}
        choices={[{ label: 'Order Maggi', onSelect: vi.fn() }]}
        onClose={() => {}}
      />,
    );

    expect(html).toContain('role="dialog"');
    expect(html).toContain('Rohan');
    expect(html).toContain('Night Canteen');
    expect(html).toContain('src="/npc.png"');
    expect(html).toContain('1/2');
    expect(html).toContain('Skip');
    // choices come later after the line finishes typing
    expect(html).not.toContain('Order Maggi');
  });

  it('keeps long lines from overflowing', () => {
    const longLine =
      'walk past the open air theatre towards cc3 and grab adrak chai outside jhalwa before your 8 am lab';
    const html = renderToStaticMarkup(
      <DialogueBox
        speakerName="Guide"
        portraitUrl="/npc.png"
        lines={[longLine]}
        onClose={() => {}}
      />,
    );

    expect(html).toContain('wrap-anywhere');
    expect(html).toContain('min-w-0');
  });
});
