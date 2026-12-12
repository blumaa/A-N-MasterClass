import { describe, expect, it } from 'vitest';
import { slugify } from './slugify';

describe('slugify', () => {
  it('makes a url slug from a title', () => {
    expect(slugify('  Shibari 101: Foundations! ')).toBe('shibari-101-foundations');
    expect(slugify('Über Knoten')).toBe('uber-knoten');
  });

  it('never ends on a hyphen after cutting to 63 characters', () => {
    const slug = slugify(`${'a'.repeat(62)} b`);
    expect(slug).toBe('a'.repeat(62));
  });
});
