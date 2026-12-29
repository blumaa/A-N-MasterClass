import { describe, expect, it } from 'vitest';
import { readToken, signToken } from './token';

const SECRET = 'a'.repeat(32);

describe('signed email link tokens', () => {
  it('round trip', () => {
    expect(readToken(signToken('one:two', 'club-email', SECRET), 'club-email', SECRET)).toBe('one:two');
  });

  it('other purpose or other secret: refused', () => {
    const token = signToken('one:two', 'club-email', SECRET);
    expect(readToken(token, 'login', SECRET)).toBeNull();
    expect(readToken(token, 'club-email', 'b'.repeat(32))).toBeNull();
  });

  it('changed payload: refused', () => {
    const [, signature] = signToken('one:two', 'club-email', SECRET).split('.');
    expect(readToken(`${Buffer.from('one:three').toString('base64url')}.${signature}`, 'club-email', SECRET)).toBeNull();
  });

  it.each(['', '.', 'abc', 'a.b.c', 'a.', '.b', '%%%.é'])('malformed %j: null, no throw', (token) => {
    expect(readToken(token, 'club-email', SECRET)).toBeNull();
  });
});
