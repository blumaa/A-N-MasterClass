import { beforeEach, describe, expect, it } from 'vitest';
import { hashClaimToken } from '@/lib/auth/claimToken';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { claimAccount } from '@/lib/auth/claimAccount';
import { platformPeople, runPeopleCommand } from './people';

const me = SEED_IDS.platformAdmin;
const NOW = new Date('2026-12-10T12:00:00Z');
let repo: FakeRepo;
beforeEach(() => {
  repo = createFakeRepo(seedDb(NOW));
});

const people = async () => (await platformPeople(repo)).map((p) => [p.email, p.isPlatformAdmin, p.isCreator]);

describe('platform people', () => {
  it('adds a new email as creator: makes the account and a platform sign-in link', async () => {
    const result = await runPeopleCommand(repo, { op: 'addPerson', email: 'new@example.test', role: 'creator' }, me, NOW);
    expect(result).toEqual({ ok: true, claimToken: expect.any(String) });
    expect(await people()).toEqual([
      ['new@example.test', false, true],
      ['platform@example.test', true, false],
    ]);
    const token = result.ok ? result.claimToken! : '';
    expect(repo.db.claimTokens.find((t) => t.tokenHash === hashClaimToken(token))?.spaceId).toBeNull();
    const signedIn = await claimAccount(repo, null, token, NOW);
    expect(signedIn).toBe((await repo.profileByEmail('new@example.test'))?.id);
  });

  it('adds an existing account as super admin with no link', async () => {
    const result = await runPeopleCommand(repo, { op: 'addPerson', email: 'alexander@example.test', role: 'admin' }, me, NOW);
    expect(result).toEqual({ ok: true });
    expect(repo.db.claimTokens.filter((t) => t.spaceId === null)).toEqual([]);
    expect((await people())[0]).toEqual(['alexander@example.test', true, false]);
  });

  it('changes and removes a role', async () => {
    await runPeopleCommand(repo, { op: 'addPerson', email: 'alexander@example.test', role: 'admin' }, me, NOW);
    expect(await runPeopleCommand(repo, { op: 'setRole', email: 'alexander@example.test', role: 'creator' }, me, NOW)).toEqual({ ok: true });
    expect((await people())[0]).toEqual(['alexander@example.test', false, true]);
    await runPeopleCommand(repo, { op: 'setRole', email: 'alexander@example.test', role: null }, me, NOW);
    expect(await people()).toEqual([['platform@example.test', true, false]]);
  });

  it('refuses changing your own role', async () => {
    expect(await runPeopleCommand(repo, { op: 'setRole', email: 'platform@example.test', role: null }, me, NOW)).toEqual({
      ok: false,
      error: 'invalid',
      message: 'You cannot change your own role.',
    });
  });
});
