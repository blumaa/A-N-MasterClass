import { describe, expect, it } from 'vitest';
import { parseTeamCommand } from './forms';

const form = (entries: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.set(k, v);
  return f;
};

describe('parseTeamCommand', () => {
  it('reads an invite, normalizing the email', () => {
    expect(parseTeamCommand(form({ op: 'invite', email: ' Kim@Example.com ', displayName: 'Kim', role: 'support' }))).toEqual({
      ok: true,
      command: { op: 'invite', email: 'kim@example.com', displayName: 'Kim', role: 'support' },
    });
  });

  it('refuses a bad email, a missing name or the owner role', () => {
    expect(parseTeamCommand(form({ op: 'invite', email: 'nope', displayName: 'Kim', role: 'support' })).ok).toBe(false);
    expect(parseTeamCommand(form({ op: 'invite', email: 'k@example.com', displayName: ' ', role: 'support' })).ok).toBe(false);
    expect(parseTeamCommand(form({ op: 'invite', email: 'k@example.com', displayName: 'Kim', role: 'shared' })).ok).toBe(false);
  });

  it('reads role changes and removals', () => {
    expect(parseTeamCommand(form({ op: 'setRole', profileId: 'p1', role: 'owner' }))).toEqual({
      ok: true,
      command: { op: 'setRole', profileId: 'p1', role: 'owner' },
    });
    expect(parseTeamCommand(form({ op: 'remove', profileId: 'p1' }))).toEqual({ ok: true, command: { op: 'remove', profileId: 'p1' } });
  });
});
