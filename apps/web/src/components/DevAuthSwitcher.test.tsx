// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DevAuthSwitcher from './DevAuthSwitcher';

afterEach(() => {
  cleanup();
});

describe('DevAuthSwitcher', () => {
  it('renders Student and Moderator buttons with active aria-pressed state', () => {
    render(<DevAuthSwitcher role="student" busy={false} onRoleChange={vi.fn()} />);

    const group = screen.getByRole('group', { name: 'Development authentication' });
    const student = screen.getByRole('button', { name: 'Student' });
    const moderator = screen.getByRole('button', { name: 'Moderator' });

    expect(group.getAttribute('aria-busy')).toBe('false');
    expect(student.getAttribute('aria-pressed')).toBe('true');
    expect(moderator.getAttribute('aria-pressed')).toBe('false');
  });

  it('invokes onRoleChange when switching roles and blocks clicks while busy', async () => {
    const user = userEvent.setup();
    const onRoleChange = vi.fn();

    const { rerender } = render(
      <DevAuthSwitcher role={null} busy={false} onRoleChange={onRoleChange} />,
    );

    const student = screen.getByRole('button', { name: 'Student' }) as HTMLButtonElement;
    const moderator = screen.getByRole('button', { name: 'Moderator' }) as HTMLButtonElement;

    expect(student.getAttribute('aria-pressed')).toBe('false');
    expect(moderator.getAttribute('aria-pressed')).toBe('false');

    await user.click(moderator);
    expect(onRoleChange).toHaveBeenCalledWith('moderator');

    rerender(<DevAuthSwitcher role="moderator" busy onRoleChange={onRoleChange} />);
    expect(
      screen.getByRole('group', { name: 'Development authentication' }).getAttribute('aria-busy'),
    ).toBe('true');
    expect(student.disabled).toBe(true);
    expect(moderator.disabled).toBe(true);

    onRoleChange.mockClear();
    await user.click(student);
    expect(onRoleChange).not.toHaveBeenCalled();
  });
});
