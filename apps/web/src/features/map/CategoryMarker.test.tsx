import { describe, expect, it } from 'vitest';
import { CATEGORY_COLORS, CATEGORY_LABELS, createCategoryIcon } from './CategoryMarker';

describe('createCategoryIcon', () => {
  it.each(['food', 'study', 'essentials', 'hangout', 'campus'] as const)(
    'creates an accessible %s marker',
    (category) => {
      const icon = createCategoryIcon(category);

      expect(icon.options.className).toContain(`campusquest-marker--${category}`);
      expect(icon.options.html).toContain(`aria-label="${CATEGORY_LABELS[category]} marker"`);
      expect(icon.options.html).toContain(CATEGORY_COLORS[category]);
      expect(icon.options.iconSize).toEqual([36, 36]);
    },
  );
});
