// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('leaflet', () => ({
  default: {
    divIcon: (options: unknown) => options,
  },
}));

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  TileLayer: () => null,
  Marker: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Popup: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
}));

import App from './App';

describe('App admin redirect guard', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/me')) {
          return new Response(null, { status: 401 });
        }
        if (url.endsWith('/config')) {
          return new Response(JSON.stringify({ devAuth: false }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(JSON.stringify({ github: false, google: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it.each(['/admin', '/admin/', '/admin/pending'])(
    'redirects non-moderator path %s to /explore',
    async (path) => {
      window.history.replaceState(null, '', path);
      render(<App initialRole="student" />);

      await waitFor(() => {
        expect(window.location.pathname).toBe('/explore');
      });
    },
  );

  it.each(['/administrator', '/admin-guide'])(
    'does not treat non-admin prefix path %s as /admin',
    async (path) => {
      window.history.replaceState(null, '', path);
      const replaceSpy = vi.spyOn(window.history, 'replaceState');
      render(<App initialRole="student" />);

      await waitFor(() => {
        expect(document.body.textContent).not.toContain('Restoring session...');
      });

      expect(window.location.pathname).toBe(path);
      expect(replaceSpy).not.toHaveBeenCalled();
    },
  );

  it('preserves active filter query params when switching between /eats and /map', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/eats?q=chai&category=food&time=03:00');
    render(<App initialRole="student" />);

    await waitFor(() => {
      expect(document.body.textContent).not.toContain('Restoring session...');
    });

    await user.click(screen.getByRole('link', { name: 'Map' }));
    expect(window.location.pathname).toBe('/map');
    expect(window.location.search).toBe('?q=chai&category=food&time=03%3A00');

    await user.click(screen.getByRole('link', { name: 'Eats' }));
    expect(window.location.pathname).toBe('/eats');
    expect(window.location.search).toBe('?q=chai&category=food&time=03%3A00');
  });
});
