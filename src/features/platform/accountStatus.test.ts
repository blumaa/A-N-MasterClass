import { describe, expect, it } from 'vitest';
import { accountStatus, accountStatusDetail, accountStatusLabel, accountStatusTone } from './accountStatus';

const NOW = new Date('2026-12-10T12:00:00Z');
const at = (iso: string) => new Date(iso);

describe('account status', () => {
  it('signed in once = active, whatever links exist', () => {
    const s = accountStatus({ profileId: 'p', lastSignInAt: at('2026-12-01T09:00:00Z'), linkExpiresAt: at('2026-12-20T00:00:00Z') }, NOW);
    expect(s).toEqual({ kind: 'active', lastSignInAt: at('2026-12-01T09:00:00Z') });
  });

  it('never signed in with a working link = invited', () => {
    const s = accountStatus({ profileId: 'p', lastSignInAt: null, linkExpiresAt: at('2026-12-20T00:00:00Z') }, NOW);
    expect(s).toEqual({ kind: 'invited', linkExpiresAt: at('2026-12-20T00:00:00Z') });
  });

  it('never signed in and no working link (expired or none) = needs a link', () => {
    expect(accountStatus({ profileId: 'p', lastSignInAt: null, linkExpiresAt: at('2026-12-01T00:00:00Z') }, NOW)).toEqual({ kind: 'needs_link' });
    expect(accountStatus(undefined, NOW)).toEqual({ kind: 'needs_link' });
  });

  it('labels', () => {
    expect(accountStatusLabel({ kind: 'active', lastSignInAt: NOW })).toBe('Active');
    expect(accountStatusLabel({ kind: 'invited', linkExpiresAt: NOW })).toBe('Invited');
    expect(accountStatusLabel({ kind: 'needs_link' })).toBe('Not signed in yet');
  });

  it('tone and detail line', () => {
    const active = { kind: 'active', lastSignInAt: at('2026-12-01T09:00:00Z') } as const;
    const invited = { kind: 'invited', linkExpiresAt: at('2026-12-20T00:00:00Z') } as const;
    expect([accountStatusTone(active), accountStatusTone(invited), accountStatusTone({ kind: 'needs_link' })]).toEqual([
      'success',
      'warning',
      'danger',
    ]);
    expect(accountStatusDetail(active)).toBe('Last signed in December 1, 2026');
    expect(accountStatusDetail(invited)).toBe('Has not signed in yet. Their link works until December 20, 2026.');
    expect(accountStatusDetail({ kind: 'needs_link' })).toBe('Has not signed in yet and has no working link. Copy a new sign-in link and send it.');
  });
});
