import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import StarRating from './StarRating';

describe('StarRating', () => {
  it('renders read-only mode with fractional rating aria-label and no buttons', () => {
    const html = renderToStaticMarkup(<StarRating value={4.3} readOnly showValue />);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Rated 4.3 out of 5 stars"');
    expect(html).toContain('4.3');
    expect(html).not.toContain('<button');
  });

  it('renders interactive mode with 5 radio buttons and descriptive aria-labels', () => {
    const html = renderToStaticMarkup(<StarRating value={3} />);
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('aria-label="Rate 1 out of 5 stars"');
    expect(html).toContain('aria-label="Rate 5 out of 5 stars"');
    expect(html).toContain('aria-checked="true"');
  });

  it('supports sm, md, and lg sizes', () => {
    const sm = renderToStaticMarkup(<StarRating value={4} readOnly size="sm" />);
    const lg = renderToStaticMarkup(<StarRating value={4} readOnly size="lg" />);
    expect(sm).toContain('width="18"');
    expect(lg).toContain('width="34"');
  });
});
