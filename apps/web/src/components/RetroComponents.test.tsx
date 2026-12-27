// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RetroButton from './RetroButton';
import RetroCard from './RetroCard';

afterEach(() => {
  cleanup();
});

describe('RetroButton', () => {
  it('defaults to a neutral button that does not submit forms', () => {
    const html = renderToStaticMarkup(<RetroButton>Explore</RetroButton>);
    expect(html).toContain('type="button"');
    expect(html).toContain('class="nes-btn retro-button"');
    expect(html).toContain('>Explore</button>');
  });

  it('combines NES variants and custom classes with native button attributes', () => {
    const html = renderToStaticMarkup(
      <RetroButton type="submit" variant="primary" className="w-full" disabled>
        Save
      </RetroButton>,
    );
    expect(html).toContain('type="submit"');
    expect(html).toContain('disabled=""');
    expect(html).toContain('class="nes-btn retro-button is-primary is-disabled w-full"');
  });

  it('disables interaction for the disabled variant', () => {
    const html = renderToStaticMarkup(<RetroButton variant="disabled">Locked</RetroButton>);
    expect(html).toContain('disabled=""');
    expect(html).toContain('is-disabled');
  });

  it('fires onClick on click and keyboard activation, and forwards ref', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const ref = createRef<HTMLButtonElement>();

    render(
      <RetroButton ref={ref} variant="success" onClick={onClick}>
        Claim XP
      </RetroButton>,
    );

    const button = screen.getByRole('button', { name: 'Claim XP' });
    expect(ref.current).toBe(button);

    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);

    button.focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it('does not fire onClick when disabled or variant is disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <>
        <RetroButton disabled onClick={onClick}>
          Disabled Prop
        </RetroButton>
        <RetroButton variant="disabled" onClick={onClick}>
          Disabled Variant
        </RetroButton>
      </>,
    );

    const btn1 = screen.getByRole('button', { name: 'Disabled Prop' }) as HTMLButtonElement;
    const btn2 = screen.getByRole('button', { name: 'Disabled Variant' }) as HTMLButtonElement;

    expect(btn1.disabled).toBe(true);
    expect(btn2.disabled).toBe(true);

    await user.click(btn1);
    await user.click(btn2);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('RetroCard', () => {
  it('defaults to a neutral container', () => {
    const html = renderToStaticMarkup(<RetroCard />);
    expect(html).toContain('<div');
    expect(html).toContain('data-variant="default"');
  });

  it('preserves semantic markup, accessibility attributes and custom classes', () => {
    const html = renderToStaticMarkup(
      <RetroCard as="article" variant="success" className="grow" aria-label="Quest">
        <h2>Completed</h2>
      </RetroCard>,
    );
    expect(html).toContain('<article');
    expect(html).toContain('aria-label="Quest"');
    expect(html).toContain('data-variant="success"');
    expect(html).toContain('class="nes-container retro-card grow"');
    expect(html).toContain('<h2>Completed</h2></article>');
  });

  it('renders section variant and interactive children in the DOM', () => {
    render(
      <RetroCard as="section" variant="error" aria-label="Alert Card">
        <p>Something went wrong</p>
      </RetroCard>,
    );

    const card = screen.getByRole('region', { name: 'Alert Card' });
    expect(card.tagName).toBe('SECTION');
    expect(card.getAttribute('data-variant')).toBe('error');
    expect(card.textContent).toContain('Something went wrong');
  });
});
