import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import AvatarPicker from './AvatarPicker';
import {
  AVATARS,
  AVATAR_STORAGE_KEY,
  DEFAULT_AVATAR_ID,
  getAvatarById,
  readSavedAvatarId,
  saveAvatarId,
} from './avatars';
import ProfilePage from './ProfilePage';

describe('AvatarPicker', () => {
  it('renders all 4 pixelated starter avatars with radio semantics', () => {
    const html = renderToStaticMarkup(<AvatarPicker selectedId="night-owl" onSelect={() => {}} />);
    for (const avatar of AVATARS) {
      expect(html).toContain(avatar.label);
    }
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('EQUIPPED');
  });

  it('falls back safely when storage is missing, corrupted, or throws', () => {
    expect(readSavedAvatarId(null)).toBe(DEFAULT_AVATAR_ID);
    expect(readSavedAvatarId({ getItem: () => 'unknown-avatar' })).toBe(DEFAULT_AVATAR_ID);
    expect(
      readSavedAvatarId({
        getItem: () => {
          throw new Error('blocked');
        },
      }),
    ).toBe(DEFAULT_AVATAR_ID);
    expect(readSavedAvatarId({ getItem: () => 'chai-scholar' })).toBe('chai-scholar');
    expect(getAvatarById('invalid').id).toBe(DEFAULT_AVATAR_ID);
  });

  it('persists only valid avatar ids', () => {
    const saved = new Map<string, string>();
    const storage = {
      setItem: (key: string, value: string) => {
        saved.set(key, value);
      },
    };
    saveAvatarId('campus-explorer', storage);
    expect(saved.get(AVATAR_STORAGE_KEY)).toBe('campus-explorer');

    saveAvatarId('not-real', storage);
    expect(saved.get(AVATAR_STORAGE_KEY)).toBe('campus-explorer');
  });
});

describe('ProfilePage', () => {
  it('renders live avatar preview badge alongside the picker', () => {
    const html = renderToStaticMarkup(<ProfilePage role="student" />);
    expect(html).toContain('Explorer Profile');
    expect(html).toContain('Active Avatar');
    expect(html).toContain('data-testid="active-avatar-label"');
    expect(html).toContain('Choose Your 8-Bit Avatar');
  });
});
