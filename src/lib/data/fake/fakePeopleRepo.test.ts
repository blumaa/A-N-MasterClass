import { beforeEach, describe, expect, it } from 'vitest';
import { createFakeRepo, type FakeRepo } from './fakeRepo';
import { SEED_IDS, seedDb } from './seed';

let repo: FakeRepo;
beforeEach(() => {
  repo = createFakeRepo(seedDb(new Date('2026-12-01T12:00:00Z')));
});

const name = async (spaceId: string, profileId: string) =>
  (await repo.spaceProfiles(spaceId)).find((p) => p.profileId === profileId)?.displayName;

describe('studio people (SQL add_person)', () => {
  it('puts an existing account in the space, named as everywhere else; null for an unknown email', async () => {
    expect(await repo.addPerson({ spaceId: SEED_IDS.natasha, email: 'ASSISTANT@example.test', displayName: 'Sam' })).toBe(SEED_IDS.assistant);
    expect(await name(SEED_IDS.natasha, SEED_IDS.assistant)).toBe('Sam (assistant)');
    expect(await repo.addPerson({ spaceId: SEED_IDS.natasha, email: 'assistant@example.test', displayName: 'Other' })).toBe(SEED_IDS.assistant);
    expect(await name(SEED_IDS.natasha, SEED_IDS.assistant)).toBe('Sam (assistant)');
    expect(await repo.addPerson({ spaceId: SEED_IDS.natasha, email: 'nobody@example.test', displayName: 'N' })).toBeNull();
  });

  it('names an account that has no name yet', async () => {
    const kim = await repo.createProfile('kim@example.test');
    await repo.addPerson({ spaceId: SEED_IDS.natasha, email: 'kim@example.test', displayName: 'Kim' });
    expect(await name(SEED_IDS.natasha, kim.id)).toBe('Kim');
  });
});
