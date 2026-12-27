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

const people = async () => (await platformPeople(repo, NOW)).map((r) => [r.profile.email, r.profile.isPlatformAdmin]);
const openLinks = (profileId: string) => repo.db.claimTokens.filter((t) => t.profileId === profileId && t.spaceId === null && !t.usedAt);

describe('platform people', () => {
  it('adds a new email: makes the account and a platform sign-in link', async () => {
    const result = await runPeopleCommand(repo, { op: 'addPerson', email: 'new@example.test' }, me, NOW);
    expect(result).toEqual({ ok: true, claimToken: expect.any(String) });
    expect(await people()).toEqual([
      ['new@example.test', true],
      ['platform@example.test', true],
    ]);
    const token = result.ok ? result.claimToken! : '';
    expect(repo.db.claimTokens.find((t) => t.tokenHash === hashClaimToken(token))?.spaceId).toBeNull();
    const signedIn = await claimAccount(repo, null, token, NOW);
    expect(signedIn).toBe((await repo.profileByEmail('new@example.test'))?.id);
  });

  it('adds an existing account too, also with a platform sign-in link', async () => {
    const result = await runPeopleCommand(repo, { op: 'addPerson', email: 'alexander@example.test' }, me, NOW);
    expect(result).toEqual({ ok: true, claimToken: expect.any(String) });
    expect(openLinks(SEED_IDS.alexanderOwner)).toHaveLength(1);
    expect((await people())[0]).toEqual(['alexander@example.test', true]);
  });

  it('copies a new sign-in link for a person: older unused links stop working', async () => {
    const first = await runPeopleCommand(repo, { op: 'addPerson', email: 'new@example.test' }, me, NOW);
    const id = (await repo.profileByEmail('new@example.test'))!.id;
    const again = await runPeopleCommand(repo, { op: 'personLink', profileId: id }, me, NOW);
    expect(again).toEqual({ ok: true, claimToken: expect.any(String) });
    expect(openLinks(id).map((t) => t.tokenHash)).toEqual([hashClaimToken(again.ok ? again.claimToken! : '')]);
    expect(await claimAccount(repo, null, first.ok ? first.claimToken! : '', NOW)).toBeNull();
  });

  it('refuses a link for someone who is no platform admin or no account', async () => {
    expect(await runPeopleCommand(repo, { op: 'personLink', profileId: SEED_IDS.alexanderOwner }, me, NOW)).toEqual({ ok: false, error: 'not_found' });
    expect(await runPeopleCommand(repo, { op: 'personLink', profileId: 'nobody' }, me, NOW)).toEqual({ ok: false, error: 'not_found' });
  });

  it('lists people with their status and owned spaces; one person in detail', async () => {
    await runPeopleCommand(repo, { op: 'addPerson', email: 'alexander@example.test' }, me, NOW);
    const rows = await platformPeople(repo, NOW);
    expect(rows.map((r) => [r.profile.email, r.status.kind, r.spaces.map((s) => s.slug)])).toEqual([
      ['alexander@example.test', 'invited', ['alexander']],
      ['platform@example.test', 'needs_link', []],
    ]);
    const person = await platformPerson(repo, SEED_IDS.alexanderOwner, NOW);
    expect(person).toMatchObject({ profile: { isPlatformAdmin: true }, status: { kind: 'invited' }, spaces: [{ slug: 'alexander' }] });
    expect(await platformPerson(repo, SEED_IDS.student, NOW)).toMatchObject({ profile: { isPlatformAdmin: false } });
    expect(await platformPerson(repo, 'nobody', NOW)).toBeNull();
  });

  it('removes a platform admin and adds them back', async () => {
    const set = (on: boolean) => runPeopleCommand(repo, { op: 'setAdmin', email: 'alexander@example.test', on }, me, NOW);
    expect(await set(true)).toEqual({ ok: true });
    expect((await people())[0]).toEqual(['alexander@example.test', true]);
    expect(await set(false)).toEqual({ ok: true });
    expect(await people()).toEqual([['platform@example.test', true]]);
  });

  it('refuses changing your own role', async () => {
    expect(await runPeopleCommand(repo, { op: 'setAdmin', email: 'platform@example.test', on: false }, me, NOW)).toEqual({
      ok: false,
      error: 'invalid',
      message: 'You cannot change your own role.',
    });
  });
});
