import { beforeEach, describe, expect, it } from 'vitest';
import { hashClaimToken } from '@/lib/auth/claimToken';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { claimAccount } from '@/lib/auth/claimAccount';
import { platformPeople, platformPerson, runPeopleCommand } from './people';

const me = SEED_IDS.platformAdmin;
const NOW = new Date('2026-12-10T12:00:00Z');
let repo: FakeRepo;
beforeEach(() => {
  repo = createFakeRepo(seedDb(NOW));
});

const people = async () => (await platformPeople(repo, NOW)).map((r) => [r.profile.email, r.profile.isPlatformAdmin, r.profile.isCreator]);
const openLinks = (profileId: string) => repo.db.claimTokens.filter((t) => t.profileId === profileId && t.spaceId === null && !t.usedAt);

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

  it('adds an existing account as super admin, also with a platform sign-in link', async () => {
    const result = await runPeopleCommand(repo, { op: 'addPerson', email: 'alexander@example.test', role: 'admin' }, me, NOW);
    expect(result).toEqual({ ok: true, claimToken: expect.any(String) });
    expect(openLinks(SEED_IDS.alexanderOwner)).toHaveLength(1);
    expect((await people())[0]).toEqual(['alexander@example.test', true, false]);
  });

  it('copies a new sign-in link for a person: older unused links stop working', async () => {
    const first = await runPeopleCommand(repo, { op: 'addPerson', email: 'new@example.test', role: 'creator' }, me, NOW);
    const id = (await repo.profileByEmail('new@example.test'))!.id;
    const again = await runPeopleCommand(repo, { op: 'personLink', profileId: id }, me, NOW);
    expect(again).toEqual({ ok: true, claimToken: expect.any(String) });
    expect(openLinks(id).map((t) => t.tokenHash)).toEqual([hashClaimToken(again.ok ? again.claimToken! : '')]);
    expect(await claimAccount(repo, null, first.ok ? first.claimToken! : '', NOW)).toBeNull();
  });

  it('refuses a link for someone with no platform role or no account', async () => {
    expect(await runPeopleCommand(repo, { op: 'personLink', profileId: SEED_IDS.alexanderOwner }, me, NOW)).toEqual({ ok: false, error: 'not_found' });
    expect(await runPeopleCommand(repo, { op: 'personLink', profileId: 'nobody' }, me, NOW)).toEqual({ ok: false, error: 'not_found' });
  });

  it('lists people with their status and owned spaces; one person in detail', async () => {
    await runPeopleCommand(repo, { op: 'addPerson', email: 'alexander@example.test', role: 'creator' }, me, NOW);
    const rows = await platformPeople(repo, NOW);
    expect(rows.map((r) => [r.profile.email, r.role, r.status.kind, r.spaces.map((s) => s.slug)])).toEqual([
      ['alexander@example.test', 'creator', 'invited', ['alexander']],
      ['platform@example.test', 'admin', 'needs_link', []],
    ]);
    const person = await platformPerson(repo, SEED_IDS.alexanderOwner, NOW);
    expect(person).toMatchObject({ role: 'creator', status: { kind: 'invited' }, spaces: [{ slug: 'alexander' }] });
    expect(await platformPerson(repo, SEED_IDS.student, NOW)).toMatchObject({ role: null });
    expect(await platformPerson(repo, 'nobody', NOW)).toBeNull();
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
