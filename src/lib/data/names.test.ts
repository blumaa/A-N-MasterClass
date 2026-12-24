import { describe, expect, it } from 'vitest';
import { createFakeRepo } from './fake/fakeRepo';
import { SEED_IDS, seedDb } from './fake/seed';
import { spaceOrHubNames } from './names';

describe('spaceOrHubNames', () => {
  it('adds Discover members to the names of the space', async () => {
    const repo = createFakeRepo(seedDb(new Date('2026-12-24T12:00:00Z')));
    await repo.ensureSpaceProfile({ spaceId: SEED_IDS.hub, profileId: SEED_IDS.student, displayName: 'Ignored' });
    await repo.ensureSpaceProfile({ spaceId: SEED_IDS.hub, profileId: SEED_IDS.assistant, displayName: 'Ignored' });
    const names = await spaceOrHubNames(repo, SEED_IDS.natasha);
    expect(names.get(SEED_IDS.student)).toBe('Robin (student)');
    expect(names.get(SEED_IDS.assistant)).toBe('Sam (assistant)');
  });
});
