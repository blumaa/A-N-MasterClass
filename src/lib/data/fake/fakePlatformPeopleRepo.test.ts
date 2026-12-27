import { beforeEach, describe, expect, it } from 'vitest';
import { ConstraintError, SELF_ROLE } from '../errors';
import { createFakeRepo, type FakeRepo } from './fakeRepo';
import { SEED_IDS, seedDb } from './seed';

let repo: FakeRepo;
beforeEach(() => {
  repo = createFakeRepo(seedDb(new Date('2026-12-10T12:00:00Z')));
});

const actorId = SEED_IDS.platformAdmin;
const people = async () => (await repo.platformPeople()).map((p) => [p.email, p.isPlatformAdmin, p.isCreator]);

describe('platform people (SQL set_platform_role)', () => {
  it('lists super admins and creators by email', async () => {
    expect(await people()).toEqual([['platform@example.test', true, false]]);
  });

  it('sets one role at a time by email (case-insensitive); null removes; unknown email = null', async () => {
    expect(await repo.setPlatformRole({ email: 'ALEXANDER@example.test', role: 'creator', actorId })).toBe(SEED_IDS.alexanderOwner);
    expect(await people()).toEqual([
      ['alexander@example.test', false, true],
      ['platform@example.test', true, false],
    ]);
    await repo.setPlatformRole({ email: 'alexander@example.test', role: 'admin', actorId });
    expect((await people())[0]).toEqual(['alexander@example.test', true, false]);
    await repo.setPlatformRole({ email: 'alexander@example.test', role: null, actorId });
    expect(await people()).toEqual([['platform@example.test', true, false]]);
    expect(await repo.setPlatformRole({ email: 'nobody@example.test', role: 'admin', actorId })).toBeNull();
  });

  it('refuses to change your own role', async () => {
    await expect(repo.setPlatformRole({ email: 'platform@example.test', role: null, actorId })).rejects.toThrow(
      new ConstraintError(SELF_ROLE),
    );
  });
});

describe('own spaces (SQL create_own_space)', () => {
  it('a creator makes a draft space they own, with their name; lists only owned spaces', async () => {
    await repo.setPlatformRole({ email: 'student@example.test', role: 'creator', actorId });
    const id = await repo.createOwnSpace({ organizationId: SEED_IDS.hub, slug: 'banjo', name: 'Banjo', ownerName: 'Robin', actorId: SEED_IDS.student });
    expect(await repo.member(id, SEED_IDS.student)).toMatchObject({ role: 'owner' });
    expect((await repo.spaceProfiles(id))[0]).toMatchObject({ profileId: SEED_IDS.student, displayName: 'Robin (student)' });
    expect((await repo.ownedSpaces(SEED_IDS.student)).map((s) => [s.slug, s.status])).toEqual([['banjo', 'draft']]);
    expect((await repo.ownedSpaces(SEED_IDS.alexanderOwner)).map((s) => s.slug)).toEqual(['alexander']);
  });

  it('refuses someone without a platform role; slug rules apply', async () => {
    await expect(repo.createOwnSpace({ organizationId: SEED_IDS.hub, slug: 'banjo', name: 'Banjo', ownerName: 'R', actorId: SEED_IDS.student })).rejects.toThrow(
      'creator required',
    );
    await expect(repo.createOwnSpace({ organizationId: SEED_IDS.hub, slug: 'alexander', name: 'A', ownerName: 'P', actorId })).rejects.toThrow(ConstraintError);
  });
});

describe('platform claim links', () => {
  it('a link without a space only works on the platform, and the reverse', async () => {
    const row = { profileId: SEED_IDS.student, expiresAt: new Date('2026-12-20T00:00:00Z'), usedAt: null };
    await repo.createClaimToken({ ...row, tokenHash: 'p'.repeat(64), spaceId: null });
    await repo.createClaimToken({ ...row, tokenHash: 's'.repeat(64), spaceId: SEED_IDS.alexander });
    const now = new Date('2026-12-10T12:00:00Z');
    expect(await repo.consumeClaimToken(SEED_IDS.alexander, 'p'.repeat(64), now)).toBeNull();
    expect(await repo.consumeClaimToken(null, 's'.repeat(64), now)).toBeNull();
    expect(await repo.consumeClaimToken(null, 'p'.repeat(64), now)).toMatchObject({ profileId: SEED_IDS.student });
  });
});
