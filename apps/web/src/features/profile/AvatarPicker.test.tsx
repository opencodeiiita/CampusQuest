import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import AvatarPicker, { AVATARS, DEFAULT_AVATAR_ID, getAvatarById } from './AvatarPicker';

describe('AvatarPicker', () => {
  it('renders all 6 pixelated avatars with radiogroup semantics', () => {
    const html = renderToStaticMarkup(
      <AvatarPicker selectedId={DEFAULT_AVATAR_ID} onSelect={() => {}} />,
    );
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('image-rendering:pixelated');
    for (const avatar of AVATARS) {
      expect(html).toContain(avatar.name);
    }
  });

  it('falls back safely to the default avatar for invalid IDs', () => {
    expect(getAvatarById('does-not-exist').id).toBe(DEFAULT_AVATAR_ID);
    expect(getAvatarById(null).id).toBe(DEFAULT_AVATAR_ID);
  });
});
