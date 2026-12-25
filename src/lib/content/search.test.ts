import { describe, expect, it } from 'vitest';
import { contentFilterOf, wordMatcher } from './search';

describe('wordMatcher', () => {
  it('needs every word, any case, any order', () => {
    const hit = wordMatcher(' Hip  rope ');
    expect(hit('Rope for the HIP')).toBe(true);
    expect(hit('Rope only')).toBe(false);
  });
  it('blank matches all', () => expect(wordMatcher(' ')('x')).toBe(true));
});

describe('contentFilterOf', () => {
  const kinds = ['text', 'video'] as const;
  it('reads the address', () => {
    expect(contentFilterOf({ type: 'video', q: ' hip ', tag: 'floor' }, kinds)).toEqual({ kind: 'video', query: 'hip', tag: 'floor' });
  });
  it('drops unknown types, repeats and blanks', () => {
    expect(contentFilterOf({ type: 'nope', q: ['a', 'b'], tag: '' }, kinds)).toEqual({ kind: null, query: '', tag: null });
  });
});
