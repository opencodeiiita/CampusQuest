import { describe, expect, it } from 'vitest';
import { id, key, oneOf, optionalText, rupees, slugSchema, text, wholeNumber } from './common.js';

describe('shared schema formatting and validation helpers', () => {
  it('trims valid strings and rejects empty or oversized text', () => {
    const schema = text('Spot name', 2, 10);
    expect(schema.parse('  Chai  ')).toBe('Chai');
    expect(() => schema.parse('   ')).toThrow();
    expect(() => schema.parse('A')).toThrow();
    expect(() => schema.parse('A'.repeat(11))).toThrow();
    expect(() => schema.parse(null)).toThrow();
    expect(() => schema.parse(undefined)).toThrow();
  });

  it('allows undefined and empty strings for optionalText while enforcing max length', () => {
    const schema = optionalText('Notes', 5);
    expect(schema.parse(undefined)).toBeUndefined();
    expect(schema.parse('  ')).toBe('');
    expect(schema.parse(' ok ')).toBe('ok');
    expect(() => schema.parse('123456')).toThrow();
  });

  it('validates slug, key, and id formats', () => {
    expect(slugSchema.parse('  bh1-canteen-2  ')).toBe('bh1-canteen-2');
    expect(() => slugSchema.parse('BH1_Canteen')).toThrow();
    expect(() => slugSchema.parse('bh1--canteen')).toThrow();

    const keySchema = key('Badge key');
    expect(keySchema.parse('night_owl_1')).toBe('night_owl_1');
    expect(() => keySchema.parse('Night-Owl')).toThrow();

    const idSchema = id('Place ID');
    expect(idSchema.parse('seed-place-01')).toBe('seed-place-01');
    expect(() => idSchema.parse('')).toThrow();
  });

  it('enforces wholeNumber, rupees, and oneOf boundaries', () => {
    const rating = wholeNumber('Rating', 1, 5);
    expect(rating.parse(1)).toBe(1);
    expect(rating.parse(5)).toBe(5);
    expect(() => rating.parse(0)).toThrow();
    expect(() => rating.parse(6)).toThrow();
    expect(() => rating.parse(3.5)).toThrow();

    const price = rupees('Price');
    expect(price.parse(0)).toBe(0);
    expect(price.parse(10000)).toBe(10000);
    expect(() => price.parse(-1)).toThrow();
    expect(() => price.parse(10001)).toThrow();
    expect(() => price.parse(12.5)).toThrow();

    const category = oneOf('Category', ['food', 'study'] as const);
    expect(category.parse('food')).toBe('food');
    expect(() => category.parse('other')).toThrow();
  });
});
