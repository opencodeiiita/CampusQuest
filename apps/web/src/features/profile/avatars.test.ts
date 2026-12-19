import { beforeEach, describe, expect, it } from 'vitest';
import {
  AVATAR_STORAGE_KEY,
  DEFAULT_AVATAR_ID,
  getAvatarById,
  getStoredAvatarId,
  isValidAvatarId,
  PLAYER_AVATARS,
  saveAvatarId,
} from './avatars';

function createMemoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => (data.has(key) ? data.get(key)! : null),
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    clear: () => data.clear(),
  };
}

describe('CampusQuest player avatars (#160)', () => {
  const storage = createMemoryStorage();

  beforeEach(() => {
    storage.clear();
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: storage },
      configurable: true,
      writable: true,
    });
  });

  it('provides at least 4 distinct starter avatars with unique IDs', () => {
    expect(PLAYER_AVATARS.length).toBeGreaterThanOrEqual(4);
    const ids = new Set(PLAYER_AVATARS.map((a) => a.id));
    expect(ids.size).toBe(PLAYER_AVATARS.length);
  });

  it('validates avatar IDs and falls back cleanly on unknown values', () => {
    expect(isValidAvatarId('night-coder')).toBe(true);
    expect(isValidAvatarId('unknown-avatar')).toBe(false);
    expect(isValidAvatarId(null)).toBe(false);
    expect(getAvatarById('unknown-avatar').id).toBe(DEFAULT_AVATAR_ID);
  });

  it('persists valid avatar selection in localStorage and safely falls back on invalid data', () => {
    expect(getStoredAvatarId()).toBe(DEFAULT_AVATAR_ID);

    saveAvatarId('bot-tinkerer');
    expect(storage.getItem(AVATAR_STORAGE_KEY)).toBe('bot-tinkerer');
    expect(getStoredAvatarId()).toBe('bot-tinkerer');

    // Invalid IDs are ignored and corrupted storage falls back to default
    saveAvatarId('not-a-real-avatar');
    expect(getStoredAvatarId()).toBe('bot-tinkerer');

    storage.setItem(AVATAR_STORAGE_KEY, 'corrupted-id');
    expect(getStoredAvatarId()).toBe(DEFAULT_AVATAR_ID);
  });
});
