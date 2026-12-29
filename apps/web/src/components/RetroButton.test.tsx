
// @vitest-environment jsdom

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import RetroButton from './RetroButton';

describe('RetroButton interactions', () => {
  it('calls its click handler when clicked', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<RetroButton onClick={onClick}>Explore</RetroButton>);

    await user.click(screen.getByRole('button', { name: 'Explore' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('supports keyboard activation with Enter', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<RetroButton onClick={onClick}>Continue</RetroButton>);

    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Continue' }),
    );

    await user.keyboard('{Enter}');

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('supports keyboard activation with Space', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<RetroButton onClick={onClick}>Select</RetroButton>);

    await user.tab();
    await user.keyboard(' ');

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not invoke its click handler when disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<RetroButton disabled onClick={onClick}>Save</RetroButton>);

    const button = screen.getByRole('button', { name: 'Save' });

    expect((button as HTMLButtonElement).disabled).toBe(true);

    await user.click(button);

    expect(onClick).not.toHaveBeenCalled();
  });

  it('disables interaction when the disabled variant is selected', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<RetroButton variant="disabled" onClick={onClick}>Locked</RetroButton>);

    const button = screen.getByRole('button', { name: 'Locked' });

    expect((button as HTMLButtonElement).disabled).toBe(true);

    await user.click(button);

    expect(onClick).not.toHaveBeenCalled();
  });
});
