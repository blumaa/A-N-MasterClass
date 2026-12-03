import { beforeEach, describe, expect, it } from 'vitest';
import { ConstraintError, SELF_ADMIN } from '../errors';
import { createFakeRepo, type FakeRepo } from './fakeRepo';
import { SEED_IDS, seedDb } from './seed';

let repo: FakeRepo;
beforeEach(() => {
  repo = createFakeRepo(seedDb(new Date('2026-12-03T12:00:00Z')));
});

describe('platform admins (SQL set_platform_admin)', () => {
  const actorId = SEED_IDS.platformAdmin;

  it('lists admins by email', async () => {
    expect((await repo.platformAdmins()).map((p) => p.email)).toEqual(['platform@example.test']);
  });

  it('grants by email (case-insensitive), revokes; null for an unknown email', async () => {
    expect(await repo.setPlatformAdmin({ email: 'ALEXANDER@example.test', on: true, actorId })).toBe(SEED_IDS.alexanderOwner);
    expect((await repo.platformAdmins()).map((p) => p.email)).toEqual(['alexander@example.test', 'platform@example.test']);
    await repo.setPlatformAdmin({ email: 'alexander@example.test', on: false, actorId });
    expect((await repo.platformAdmins()).map((p) => p.id)).toEqual([actorId]);
    expect(await repo.setPlatformAdmin({ email: 'nobody@example.test', on: true, actorId })).toBeNull();
  });

  it('refuses to remove yourself', async () => {
    await expect(repo.setPlatformAdmin({ email: 'platform@example.test', on: false, actorId })).rejects.toThrow(
      new ConstraintError(SELF_ADMIN),
    );
  });
});
