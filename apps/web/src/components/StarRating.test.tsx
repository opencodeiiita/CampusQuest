import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import StarRating from './StarRating';

describe('StarRating', () => {
  it('renders read-only fractional ratings (e.g. 4.3) with crisp clipPath and accessible label', () => {
    const html = renderToStaticMarkup(<StarRating value={4.3} readOnly showValue />);

    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Rated 4.3 out of 5 stars"');
    expect(html).toContain('clip-path:inset(0 70% 0 0)');
    expect(html).toContain('>4.3<');
    expect(html).not.toContain('role="radio"');
  });

  it('clamps out-of-range and non-finite values safely in read-only mode', () => {
    expect(renderToStaticMarkup(<StarRating value={7.8} readOnly />)).toContain(
      'Rated 5 out of 5 stars',
    );
    expect(renderToStaticMarkup(<StarRating value={-2} readOnly />)).toContain(
      'Rated 0 out of 5 stars',
    );
    expect(renderToStaticMarkup(<StarRating value={Number.NaN} readOnly />)).toContain(
      'Rated 0 out of 5 stars',
    );
  });

  it('renders interactive radiogroup with exact ARIA labels and roving tabIndex', () => {
    const html = renderToStaticMarkup(<StarRating value={4} showValue />);

    expect(html).toContain('role="radiogroup"');
    for (let star = 1; star <= 5; star += 1) {
      expect(html).toContain(`aria-label="Rate ${star} out of 5 stars"`);
    }
    expect(html).toContain('aria-label="Rate 4 out of 5 stars" tabindex="0"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('>4/5<');
  });

  it('supports sm, md, and lg visual size presets cleanly', () => {
    const smHtml = renderToStaticMarkup(<StarRating value={3} readOnly size="sm" />);
    const mdHtml = renderToStaticMarkup(<StarRating value={3} readOnly size="md" />);
    const lgHtml = renderToStaticMarkup(<StarRating value={3} readOnly size="lg" />);

    expect(smHtml).toContain('width="16" height="16"');
    expect(mdHtml).toContain('width="24" height="24"');
    expect(lgHtml).toContain('width="32" height="32"');
  });
});
