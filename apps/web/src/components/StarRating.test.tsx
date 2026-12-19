import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import StarRating from './StarRating';

describe('StarRating (#163)', () => {
  it('renders read-only fractional average ratings with accurate ARIA label and partial star clip', () => {
    const html = renderToStaticMarkup(<StarRating value={4.3} readOnly showValue />);

    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Rated 4.3 out of 5 stars"');
    expect(html).toContain('data-readonly="true"');
    expect(html).toContain('>4.3</span>');

    // 4 full stars (100%) + 1 partial star (30%)
    const fills = Array.from(html.matchAll(/data-fill-percent="(\d+)"/g), (m) => Number(m[1]));
    expect(fills).toEqual([100, 100, 100, 100, 30]);
  });

  it('renders interactive radiogroup with 5 accessible star buttons and checked state', () => {
    const html = renderToStaticMarkup(<StarRating value={3} onChange={() => {}} showValue />);

    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('data-readonly="false"');
    for (let i = 1; i <= 5; i += 1) {
      expect(html).toContain(`aria-label="Rate ${i} out of 5 stars"`);
    }
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('data-star-value="3"');
    expect(html).toContain('>3/5</span>');
  });

  it('supports sm, md, and lg size presets', () => {
    const smHtml = renderToStaticMarkup(<StarRating value={5} readOnly size="sm" />);
    const mdHtml = renderToStaticMarkup(<StarRating value={5} readOnly size="md" />);
    const lgHtml = renderToStaticMarkup(<StarRating value={5} readOnly size="lg" />);

    expect(smHtml).toContain('width="18"');
    expect(mdHtml).toContain('width="24"');
    expect(lgHtml).toContain('width="32"');
  });

  it('clamps out-of-range values safely to [0, 5]', () => {
    const lowHtml = renderToStaticMarkup(<StarRating value={-2} readOnly />);
    const highHtml = renderToStaticMarkup(<StarRating value={9} readOnly />);

    expect(lowHtml).toContain('aria-label="Rated 0 out of 5 stars"');
    expect(highHtml).toContain('aria-label="Rated 5 out of 5 stars"');
  });
});
