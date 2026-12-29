// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RetroButton from './RetroButton';
import RetroCard from './RetroCard';

afterEach(cleanup);

describe('RetroButton', () => {
  it('skips disabled actions and submits only through the explicit submit button', async () => {
    const user = userEvent.setup();
    const preview = vi.fn();
    const submit = vi.fn();
    render(
      <RetroCard as="article" aria-label="Edit place">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <RetroButton disabled type="submit">
            Publish
          </RetroButton>
          <RetroButton variant="disabled" type="submit">
            Delete
          </RetroButton>
          <RetroButton onClick={preview}>Preview</RetroButton>
          <RetroButton type="submit">Save</RetroButton>
        </form>
      </RetroCard>,
    );
    const card = within(screen.getByRole('article', { name: 'Edit place' }));
    await user.click(card.getByRole('button', { name: 'Delete' }));
    await user.tab();
    expect(document.activeElement).toBe(card.getByRole('button', { name: 'Preview' }));
    await user.keyboard(' ');
    expect(preview).toHaveBeenCalledTimes(1);
    expect(submit).not.toHaveBeenCalled();
    await user.tab();
    expect(document.activeElement).toBe(card.getByRole('button', { name: 'Save' }));
    await user.keyboard('{Enter}');
    expect(submit).toHaveBeenCalledTimes(1);
  });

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
});
