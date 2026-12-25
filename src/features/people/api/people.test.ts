import { beforeEach, describe, expect, it } from 'vitest';
import { hashClaimToken } from '@/lib/auth/claimToken';
import { resolveViewer, type Viewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import type { PeopleCommand } from '../forms';
import { runPeopleCommand, studioPeople, studioPerson } from './people';

const NOW = new Date('2026-12-01T12:00:00Z');
let repo: FakeRepo;
let offerId: string;
beforeEach(async () => {
  repo = createFakeRepo(seedDb(NOW));
  offerId = (await repo.createOffer({ spaceId: SEED_IDS.alexander, slug: 'full', title: 'Full course', priceCents: 4900, currency: 'EUR' })).id;
  await repo.setOfferItems(offerId, [{ productId: SEED_IDS.patterns, accessGroupId: null }]);
  await repo.upsertContact({ spaceId: SEED_IDS.alexander, email: 'student@example.test', profileId: SEED_IDS.student, consent: null });
});

const as = async (profileId: string): Promise<Viewer> => (await resolveViewer(repo, 'alexander', profileId))!;
const run = async (who: string, command: PeopleCommand) => runPeopleCommand(repo, await as(who), command, NOW);
const patternsGrant = async (profileId: string) =>
  (await repo.grants(SEED_IDS.alexander, profileId, NOW)).find((g) => g.productId === SEED_IDS.patterns);

describe('studioPeople', () => {
  it('customers.manage only; contacts with names, and the offers to grant', async () => {
    expect(await studioPeople(repo, await as(SEED_IDS.assistant))).toBeNull();
    const view = (await studioPeople(repo, await as(SEED_IDS.alexanderOwner)))!;
    expect(view.people).toMatchObject([{ profileId: SEED_IDS.student, email: 'student@example.test', displayName: 'Robin (student)' }]);
    expect(view.offers).toMatchObject([{ id: offerId, title: 'Full course' }]);
  });
});

describe('studioPerson', () => {
  it("shows a contact's live access; null for someone who is not a contact here", async () => {
    const owner = await as(SEED_IDS.alexanderOwner);
    const person = (await studioPerson(repo, owner, SEED_IDS.student, NOW))!;
    expect(person).toMatchObject({ email: 'student@example.test', displayName: 'Robin (student)' });
    const live = await repo.grants(SEED_IDS.alexander, SEED_IDS.student, NOW);
    expect(person.access.map((a) => a.grantId).toSorted()).toEqual(live.map((g) => g.id).toSorted());
    expect(person.access.find((a) => a.grantId === 'grant-student-101')).toMatchObject({ productTitle: 'Shibari 101', source: 'manual' });
    expect(await studioPerson(repo, owner, SEED_IDS.natashaOwner, NOW)).toBeNull();
    expect(await studioPerson(repo, await as(SEED_IDS.assistant), SEED_IDS.student, NOW)).toBeNull();
  });
});

describe('runPeopleCommand', () => {
  it('adds a new email: account, name, contact, manual grant and a one-time sign-in link', async () => {
    const result = await run(SEED_IDS.alexanderOwner, { op: 'add', email: 'kim@example.test', displayName: 'Kim', offerId });
    expect(result).toMatchObject({ ok: true, claimToken: expect.any(String) });
    const kim = (await repo.profileByEmail('kim@example.test'))!;
    expect(result).toMatchObject({ id: kim.id });
    expect(await patternsGrant(kim.id)).toMatchObject({ source: 'manual' });
    expect((await repo.contacts(SEED_IDS.alexander)).find((c) => c.email === 'kim@example.test')).toMatchObject({ profileId: kim.id });
    expect((await repo.spaceProfiles(SEED_IDS.alexander)).find((p) => p.profileId === kim.id)?.displayName).toBe('Kim');
    const token = result.ok ? result.claimToken! : '';
    expect(await repo.consumeClaimToken(SEED_IDS.alexander, hashClaimToken(token), NOW)).toMatchObject({ profileId: kim.id });
  });

  it('adds an existing account without a sign-in link (no takeover of an existing account)', async () => {
    expect(await run(SEED_IDS.alexanderOwner, { op: 'add', email: 'NATASHA@example.test', displayName: 'N', offerId })).toEqual({
      ok: true,
      id: SEED_IDS.natashaOwner,
    });
    expect(await patternsGrant(SEED_IDS.natashaOwner)).toBeTruthy();
  });

  it('grants an offer to a contact and revokes one access', async () => {
    expect(await run(SEED_IDS.alexanderOwner, { op: 'grant', profileId: SEED_IDS.student, offerId })).toEqual({ ok: true });
    const grant = (await patternsGrant(SEED_IDS.student))!;
    expect(await run(SEED_IDS.alexanderOwner, { op: 'revoke', profileId: SEED_IDS.student, grantId: grant.id })).toEqual({ ok: true });
    expect(await patternsGrant(SEED_IDS.student)).toBeUndefined();
  });

  it('refuses without customers.manage, an offer of another space, a non-contact, a grant of someone else', async () => {
    expect(await run(SEED_IDS.assistant, { op: 'grant', profileId: SEED_IDS.student, offerId })).toEqual({ ok: false, error: 'forbidden' });
    const other = (await repo.createOffer({ spaceId: SEED_IDS.natasha, slug: 'x', title: 'X', priceCents: 0, currency: 'EUR' })).id;
    expect(await run(SEED_IDS.alexanderOwner, { op: 'grant', profileId: SEED_IDS.student, offerId: other })).toEqual({ ok: false, error: 'not_found' });
    expect(await run(SEED_IDS.alexanderOwner, { op: 'grant', profileId: SEED_IDS.assistant, offerId })).toEqual({ ok: false, error: 'not_found' });
    expect(await run(SEED_IDS.alexanderOwner, { op: 'revoke', profileId: SEED_IDS.assistant, grantId: 'grant-student-101' })).toEqual({
      ok: false,
      error: 'not_found',
    });
  });
});
