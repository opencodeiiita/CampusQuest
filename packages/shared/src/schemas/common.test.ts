import { describe, expect, it } from 'vitest';
import { optionalText, rupees, text, wholeNumber } from './common.js';

describe('form values', () => {
  it('checks length after trimming while preserving internal spaces', () => {
    const name = text('Name', 3, 4);
    expect(name.parse('  A  B\n')).toBe('A  B');
    expect(name.safeParse('  AB ').success).toBe(false);
    expect(name.safeParse('ABCDE').success).toBe(false);
  });

  it('distinguishes omitted notes from a cleared field and rejects null', () => {
    const notes = optionalText('Notes', 10);
    expect(notes.parse(undefined)).toBeUndefined();
    expect(notes.parse(' \t ')).toBe('');
    expect(notes.safeParse(null).success).toBe(false);
  });

  it('allows zero rupees but requires ratings to start at one', () => {
    const price = rupees('Price');
    const rating = wholeNumber('Rating', 1, 5);
    expect(price.parse(0)).toBe(0);
    expect(price.parse(10_000)).toBe(10_000);
    expect(price.safeParse(10_001).success).toBe(false);
    expect(rating.safeParse(0).success).toBe(false);
    expect(rating.parse(5)).toBe(5);
    for (const invalid of ['2', 2.5, NaN, null, undefined]) {
      expect(price.safeParse(invalid).success).toBe(false);
      expect(rating.safeParse(invalid).success).toBe(false);
    }
  });
});
