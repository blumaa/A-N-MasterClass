import { describe, expect, it } from 'vitest';
import { parsePeopleCommand } from './forms';

const form = (entries: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.set(k, v);
  return f;
};

describe('parsePeopleCommand', () => {
  it('reads an add, normalizing the email', () => {
    expect(parsePeopleCommand(form({ op: 'add', email: ' Kim@Example.com ', displayName: 'Kim', offerId: 'o1' }))).toEqual({
      ok: true,
      command: { op: 'add', email: 'kim@example.com', displayName: 'Kim', offerId: 'o1' },
    });
  });

  it('refuses a bad email, a missing name or no offer', () => {
    expect(parsePeopleCommand(form({ op: 'add', email: 'nope', displayName: 'Kim', offerId: 'o1' })).ok).toBe(false);
    expect(parsePeopleCommand(form({ op: 'add', email: 'k@example.com', displayName: ' ', offerId: 'o1' })).ok).toBe(false);
    expect(parsePeopleCommand(form({ op: 'add', email: 'k@example.com', displayName: 'Kim', offerId: '' })).ok).toBe(false);
  });

  it('reads grant and revoke', () => {
    expect(parsePeopleCommand(form({ op: 'grant', profileId: 'p1', offerId: 'o1' }))).toEqual({
      ok: true,
      command: { op: 'grant', profileId: 'p1', offerId: 'o1' },
    });
    expect(parsePeopleCommand(form({ op: 'revoke', profileId: 'p1', grantId: 'g1' }))).toEqual({
      ok: true,
      command: { op: 'revoke', profileId: 'p1', grantId: 'g1' },
    });
  });
});
