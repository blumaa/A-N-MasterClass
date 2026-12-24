import { describe, expect, it } from 'vitest';
import { createFakeRepo } from './fake/fakeRepo';
import { SEED_IDS, seedDb } from './fake/seed';
import { spaceOrHubNames } from './names';

describe('spaceOrHubNames', () => {
  it('takes the name used in the space, else the Discover name', async () => {
    const repo = createFakeRepo(seedDb(new Date('2026-12-24T12:00:00Z')));
    await repo.ensureSpaceProfile({ spaceId: SEED_IDS.hub, profileId: SEED_IDS.student, displayName: 'Robin on Discover' });
    await repo.ensureSpaceProfile({ spaceId: SEED_IDS.hub, profileId: SEED_IDS.assistant, displayName: 'Sam on Discover' });
    const names = await spaceOrHubNames(repo, SEED_IDS.natasha);
    expect(names.get(SEED_IDS.student)).toBe('Robin (student)');
    expect(names.get(SEED_IDS.assistant)).toBe('Sam on Discover');
  });
});
