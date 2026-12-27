// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

async function renderToggle(stored?: string) {
  vi.stubGlobal('localStorage', { getItem: () => stored ?? null, setItem: () => {} });
  vi.resetModules();
  const { default: MuteToggle } = await import('./MuteToggle');
  return renderToStaticMarkup(<MuteToggle />);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('MuteToggle', () => {
  it('shows the sound-on state by default', async () => {
    const html = await renderToggle();
    expect(html).toContain('aria-label="Mute sound effects"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('title="Mute sound"');
  });

  it('shows the muted state saved from an earlier visit', async () => {
    const html = await renderToggle('true');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('title="Turn sound on"');
  });

  it('toggles muted state on click and plays click SFX only when unmuting', async () => {
    const user = userEvent.setup();
    const playSfx = vi.fn();
    let muted = false;

    vi.doMock('../lib/audio', () => ({
      isMuted: () => muted,
      setMuted: (next: boolean) => {
        muted = next;
      },
      playSfx,
    }));

    vi.resetModules();
    const { default: MuteToggle } = await import('./MuteToggle');
    render(<MuteToggle />);

    const button = screen.getByRole('button', { name: 'Mute sound effects' });
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(button.title).toBe('Mute sound');

    // Muting should not play click sound
    await user.click(button);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.title).toBe('Turn sound on');
    expect(playSfx).not.toHaveBeenCalled();

    // Unmuting plays click sound
    await user.click(button);
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(button.title).toBe('Mute sound');
    expect(playSfx).toHaveBeenCalledTimes(1);
    expect(playSfx).toHaveBeenCalledWith('click');
  });
});
