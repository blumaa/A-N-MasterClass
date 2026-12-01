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
  it('gives an existing account a space profile; keeps an existing name; null for an unknown email', async () => {
    expect(await repo.addPerson({ spaceId: SEED_IDS.natasha, email: 'ASSISTANT@example.test', displayName: 'Sam' })).toBe(SEED_IDS.assistant);
    expect(await name(SEED_IDS.natasha, SEED_IDS.assistant)).toBe('Sam');
    expect(await repo.addPerson({ spaceId: SEED_IDS.natasha, email: 'assistant@example.test', displayName: 'Other' })).toBe(SEED_IDS.assistant);
    expect(await name(SEED_IDS.natasha, SEED_IDS.assistant)).toBe('Sam');
    expect(await repo.addPerson({ spaceId: SEED_IDS.natasha, email: 'nobody@example.test', displayName: 'N' })).toBeNull();
  });
});
