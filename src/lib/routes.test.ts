import { describe, expect, it } from 'vitest';
import { claimPath, handoffPath, safeNext, signInFor } from './routes';

describe('claimPath', () => {
  it('encodes the token', () => {
    expect(claimPath('a b')).toBe('/claim/a%20b');
  });
});

describe('handoffPath', () => {
  it('carries the token and the page to land on', () => {
    expect(handoffPath('a b', '/studio')).toBe('/handoff?token=a%20b&next=%2Fstudio');
  });
});

describe('sign-in with a way back', () => {
  it('carries the page to return to', () => {
    expect(signInFor('/studio')).toBe('/login?next=%2Fstudio');
  });

  it('only returns to a page on this site', () => {
    expect(safeNext('/studio/people')).toBe('/studio/people');
    for (const bad of [null, '', 'studio', '//evil.test', '/\\evil.test', 'https://evil.test/studio']) {
      expect(safeNext(bad)).toBeNull();
    }
  });
});
