import { expect, it } from 'vitest';
import { createFakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { organizationOptions } from './organizations';

it('lists organizations only, never their spaces', async () => {
  const repo = createFakeRepo(seedDb(new Date('2026-12-27T12:00:00Z')));
  const id = await repo.createOrganization({ slug: 'old-time', name: 'Old-Time' });
  expect(await organizationOptions(repo)).toEqual([
    { id: SEED_IDS.hub, name: 'Discover Kinbaku' },
    { id, name: 'Old-Time' },
  ]);
});
