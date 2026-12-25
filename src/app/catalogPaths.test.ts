import { describe, expect, it } from 'vitest';
import { boughtHref } from './catalogPaths';

describe('boughtHref', () => {
  it('one program, coaching or club: its page', () => {
    expect(boughtHref([{ kind: 'program', slug: 'rope' }])).toBe('/programs/rope');
    expect(boughtHref([{ kind: 'coaching', slug: 'one' }])).toBe('/coaching/one');
  });

  it('a bundle, or a kind without a page of its own: Yours on the space page', () => {
    expect(boughtHref([{ kind: 'program', slug: 'a' }, { kind: 'coaching', slug: 'b' }])).toBe('/#offers');
    expect(boughtHref([{ kind: 'community', slug: 'c' }])).toBe('/#offers');
    expect(boughtHref([])).toBe('/#offers');
  });
});
