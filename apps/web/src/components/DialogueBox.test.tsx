import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import DialogueBox from './DialogueBox';

const sampleLines = [
  'Coding till 3 AM again? Grab a Cheese Maggi before the kettle cools!',
  'BH-1 Nescafe stays open until 03:30 on most lab nights.',
];

describe('DialogueBox', () => {
  it('renders nothing when open is false or lines array is empty', () => {
    expect(
      renderToStaticMarkup(
        <DialogueBox
          open={false}
          speakerName="Rohan"
          portraitUrl="/npc.png"
          lines={sampleLines}
          onClose={() => {}}
        />,
      ),
    ).toBe('');

    expect(
      renderToStaticMarkup(
        <DialogueBox speakerName="Rohan" portraitUrl="/npc.png" lines={[]} onClose={() => {}} />,
      ),
    ).toBe('');
  });

  it('renders speaker nameplate, role, portrait, and mid-typing skip prompt initially', () => {
    const html = renderToStaticMarkup(
      <DialogueBox
        speakerName='Rohan "Maggi" Verma'
        speakerRole="Night Canteen Quartermaster"
        portraitUrl="/assets/vendor-npc.png"
        lines={sampleLines}
        choices={[{ label: 'Order Cheese Maggi', onSelect: vi.fn() }]}
        onShowOnMap={vi.fn()}
        onRatePlace={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('Rohan &quot;Maggi&quot; Verma');
    expect(html).toContain('Night Canteen Quartermaster');
    expect(html).toContain('src="/assets/vendor-npc.png"');
    expect(html).toContain('1/2');
    expect(html).toContain('Skip');
    expect(html).not.toContain('Order Cheese Maggi');
    expect(html).not.toContain('Show on Map');
  });

  it('shows Next prompt when a non-final line finishes typing', () => {
    const html = renderToStaticMarkup(
      <DialogueBox
        speakerName="Ananya Sen"
        portraitUrl="/assets/student-npc.png"
        lines={sampleLines}
        initialLineIndex={0}
        initialRevealAll
        choices={[{ label: 'Ask about power sockets', onSelect: vi.fn() }]}
        onClose={vi.fn()}
      />,
    );

    expect(html).toContain(sampleLines[0]);
    expect(html).toContain('Next');
    expect(html).not.toContain('Ask about power sockets');
  });

  it('reveals choices and quick action links once the final line completes', () => {
    const html = renderToStaticMarkup(
      <DialogueBox
        speakerName='Rohan "Maggi" Verma'
        portraitUrl="/assets/vendor-npc.png"
        lines={sampleLines}
        initialLineIndex={1}
        initialRevealAll
        choices={[
          { label: 'Order Cheese Maggi (Rs. 45)', onSelect: vi.fn(), variant: 'primary' },
          { label: 'Ask for campus tips', onSelect: vi.fn() },
        ]}
        onShowOnMap={vi.fn()}
        onRatePlace={vi.fn()}
        actions={[{ label: 'Open Menu', icon: 'eats', href: '/eats' }]}
        onClose={vi.fn()}
      />,
    );

    expect(html).toContain('2/2');
    expect(html).toContain(sampleLines[1]);
    expect(html).toContain('Order Cheese Maggi (Rs. 45)');
    expect(html).toContain('Ask for campus tips');
    expect(html).toContain('Show on Map');
    expect(html).toContain('Rate this Place');
    expect(html).toContain('Open Menu');
  });

  it('renders Continue button on final line when no choices are supplied', () => {
    const html = renderToStaticMarkup(
      <DialogueBox
        speakerName="Gatekeeper"
        portraitUrl="/assets/vendor-npc.png"
        lines={['Welcome to IIIT Allahabad!']}
        initialRevealAll
        onClose={vi.fn()}
      />,
    );

    expect(html).toContain('Continue');
    expect(html).not.toContain('role="group"');
  });

  it('applies wrapping classes so long dialogue text never overflows narrow viewports', () => {
    const longLine =
      'Follow the main campus road past Muktaangan Open Air Theatre toward CC-3 and grab adrak chai outside Jhalwa Chauraha before your 8 AM lab session.';
    const html = renderToStaticMarkup(
      <DialogueBox
        speakerName="Campus Guide"
        portraitUrl="/assets/student-npc.png"
        lines={[longLine]}
        initialRevealAll
        onClose={vi.fn()}
      />,
    );

    expect(html).toContain('wrap-anywhere');
    expect(html).toContain('min-w-0');
    expect(html).toContain(longLine);
  });
});
