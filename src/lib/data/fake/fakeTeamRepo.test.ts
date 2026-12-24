import { beforeEach, describe, expect, it } from 'vitest';
import { ALREADY_MEMBER, ConstraintError } from '../errors';
import { createFakeRepo, type FakeRepo } from './fakeRepo';
import { SEED_IDS, seedDb } from './seed';

let repo: FakeRepo;
beforeEach(() => {
  repo = createFakeRepo(seedDb(new Date('2026-12-01T12:00:00Z')));
});

describe('studio team (SQL space_staff, add_staff)', () => {
  it('lists staff with name and email', async () => {
    expect((await repo.staff(SEED_IDS.alexander)).toSorted((a, b) => a.email.localeCompare(b.email))).toEqual([
      { profileId: SEED_IDS.alexanderOwner, role: 'owner', displayName: 'Alexander', email: 'alexander@example.test' },
      { profileId: SEED_IDS.assistant, role: 'assistant', displayName: 'Sam (assistant)', email: 'assistant@example.test' },
    ]);
  });

  it('adds an existing account under their own name; null for an unknown email; once only', async () => {
    const row = { spaceId: SEED_IDS.natasha, email: 'ASSISTANT@example.test', role: 'support' as const, displayName: 'Sam' };
    expect(await repo.addStaff(row)).toBe(SEED_IDS.assistant);
    expect(await repo.member(SEED_IDS.natasha, SEED_IDS.assistant)).toMatchObject({ role: 'support' });
    expect((await repo.spaceProfiles(SEED_IDS.natasha)).find((p) => p.profileId === SEED_IDS.assistant)?.displayName).toBe('Sam (assistant)');
    await expect(repo.addStaff(row)).rejects.toThrow(new ConstraintError(ALREADY_MEMBER));
    expect(await repo.addStaff({ ...row, email: 'nobody@example.test' })).toBeNull();
  });

  it('changes a role; removing drops community ticks in the space', async () => {
    await repo.setMemberRole(SEED_IDS.alexander, SEED_IDS.assistant, 'admin');
    expect(await repo.member(SEED_IDS.alexander, SEED_IDS.assistant)).toMatchObject({ role: 'admin' });
    await repo.setCommunityStaff(SEED_IDS.community, SEED_IDS.assistant, true);
    await repo.removeMember(SEED_IDS.alexander, SEED_IDS.assistant);
    expect(await repo.member(SEED_IDS.alexander, SEED_IDS.assistant)).toBeNull();
    expect(await repo.communityStaff(SEED_IDS.community)).toEqual([]);
  });
});
