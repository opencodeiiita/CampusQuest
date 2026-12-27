import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  devLogin,
  getAuthConfig,
  getAuthProviders,
  getCurrentUser,
  logout,
  oauthLoginUrl,
} from './auth';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('auth helpers', () => {
  it('builds OAuth login URLs for supported providers', () => {
    expect(oauthLoginUrl('github')).toMatch(/\/api\/auth\/github$/);
    expect(oauthLoginUrl('google')).toMatch(/\/api\/auth\/google$/);
  });

  it('returns null from getCurrentUser on 401 and throws on server error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 401, ok: false }));
    await expect(getCurrentUser()).resolves.toBeNull();

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 500, ok: false }));
    await expect(getCurrentUser()).rejects.toThrow('Unable to restore session');
  });

  it('returns user from getCurrentUser, config, and providers on 200', async () => {
    const user = {
      id: 'u1',
      email: 'student@iiita.ac.in',
      username: 'riddhi',
      displayName: 'Riddhi',
      avatarUrl: null,
      role: 'student' as const,
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ status: 200, ok: true, json: async () => ({ user }) })
      .mockResolvedValueOnce({ status: 200, ok: true, json: async () => ({ devAuth: true }) })
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({ github: true, google: false }),
      });

    vi.stubGlobal('fetch', fetchMock);

    await expect(getCurrentUser()).resolves.toEqual(user);
    await expect(getAuthConfig()).resolves.toEqual({ devAuth: true });
    await expect(getAuthProviders()).resolves.toEqual({ github: true, google: false });
  });

  it('posts role on devLogin, calls logout, and throws on failed requests', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({ user: { id: 'm1', role: 'moderator' } }),
      })
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({ success: true }),
      })
      .mockResolvedValueOnce({ status: 403, ok: false });

    vi.stubGlobal('fetch', fetchMock);

    const mod = await devLogin('moderator');
    expect(mod.role).toBe('moderator');
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      expect.stringMatching(/\/api\/auth\/dev-login$/),
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        body: JSON.stringify({ role: 'moderator' }),
      }),
    );

    await expect(logout()).resolves.toBeUndefined();
    await expect(getAuthConfig()).rejects.toThrow('Authentication request failed (403)');
  });
});
