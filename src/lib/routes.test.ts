import { describe, expect, it } from 'vitest';
import { claimPath, handoffPath, isHandoffLink, safeNext, signInFor } from './routes';

describe('claimPath', () => {
  it('encodes the token', () => {
    expect(claimPath('a b')).toBe('/claim/a%20b');
    expect(claimPath('a', '/clubs/x?y=1')).toBe('/claim/a?next=%2Fclubs%2Fx%3Fy%3D1');
  });
});

describe('handoffPath', () => {
  it('carries the token and the page to land on', () => {
    expect(handoffPath('a b', '/studio')).toBe('/handoff?token=a%20b&next=%2Fstudio');
  });
});

describe('isHandoffLink', () => {
  it('knows the token-minting routes, not pages with similar names', () => {
    for (const href of ['/open/natasha?next=%2F', '/open-studio/natasha', '/open-community', '/open-community?next=%2Fhome']) {
      expect(isHandoffLink(href)).toBe(true);
    }
    for (const href of ['/', '/opening', '/programs/open', '/open-communityx', 'https://a.test/open/x']) {
      expect(isHandoffLink(href)).toBe(false);
    }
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
