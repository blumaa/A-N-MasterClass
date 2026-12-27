import { beforeEach, describe, expect, it } from 'vitest';
import { ConstraintError, SELF_ROLE } from '../errors';
import { createFakeRepo, type FakeRepo } from './fakeRepo';
import { SEED_IDS, seedDb } from './seed';

let repo: FakeRepo;
beforeEach(() => {
  repo = createFakeRepo(seedDb(new Date('2026-12-10T12:00:00Z')));
});

const actorId = SEED_IDS.platformAdmin;
const people = async () => (await repo.platformPeople()).map((p) => p.email);

describe('platform people (SQL set_platform_role)', () => {
  it('makes a platform admin by email (case-insensitive) and back; unknown email = null', async () => {
    expect(await people()).toEqual(['platform@example.test']);
    expect(await repo.setPlatformAdmin({ email: 'ALEXANDER@example.test', isAdmin: true, actorId })).toBe(SEED_IDS.alexanderOwner);
    expect(await people()).toEqual(['alexander@example.test', 'platform@example.test']);
    await repo.setPlatformAdmin({ email: 'alexander@example.test', isAdmin: false, actorId });
    expect(await people()).toEqual(['platform@example.test']);
    expect(await repo.setPlatformAdmin({ email: 'nobody@example.test', isAdmin: true, actorId })).toBeNull();
  });

  it('refuses to change your own role', async () => {
    await expect(repo.setPlatformAdmin({ email: 'platform@example.test', isAdmin: false, actorId })).rejects.toThrow(new ConstraintError(SELF_ROLE));
  });
});

describe('own spaces (SQL create_own_space)', () => {
  const own = { organizationId: SEED_IDS.hub, slug: 'banjo', name: 'Banjo', ownerName: 'Alex', actorId: SEED_IDS.alexanderOwner };

  it('an admin of the organization makes a draft space there and owns it', async () => {
    const id = await repo.createOwnSpace(own);
    expect(await repo.member(id, SEED_IDS.alexanderOwner)).toMatchObject({ role: 'owner' });
    expect((await repo.ownedSpaces(SEED_IDS.alexanderOwner)).map((s) => [s.slug, s.status])).toEqual([
      ['alexander', 'live'],
      ['banjo', 'draft'],
    ]);
    expect((await repo.ownedSpaces(SEED_IDS.natashaOwner)).map((s) => s.slug)).toEqual(['natasha']);
  });

  it('refuses everyone else; slug rules apply', async () => {
    await expect(repo.createOwnSpace({ ...own, actorId: SEED_IDS.student })).rejects.toThrow('admin of the organization required');
    await expect(repo.createOwnSpace({ ...own, slug: 'alexander' })).rejects.toThrow(ConstraintError);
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
