import { beforeEach, describe, expect, it } from 'vitest';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { FIDDLE_IDS, seedFiddle } from '@/lib/data/fake/seedFiddle';
import { landing } from './landing';

let repo: FakeRepo;
beforeEach(() => {
  repo = createFakeRepo(seedFiddle(seedDb(new Date('2026-12-27T12:00:00Z'))));
});
const at = async (spaceId: string, profileId: string) => landing(repo, (await repo.spaceById(spaceId))!, profileId, '/home');

describe('landing after sign-in', () => {
  it('a member goes straight on', async () => {
    expect(await at(SEED_IDS.hub, SEED_IDS.student)).toBe('/home');
  });

  it('a person without a name in this organization chooses one first', async () => {
    const { id } = await repo.createProfile('new@example.test');
    expect(await at(SEED_IDS.hub, id)).toBe('/welcome?next=%2Fhome');
  });

  it('a member of another organization is new here', async () => {
    expect(await at(FIDDLE_IDS.organization, SEED_IDS.assistant)).toBe('/welcome?next=%2Fhome');
  });

  it('a space and the platform owner: no question', async () => {
    const { id } = await repo.createProfile('new@example.test');
    expect(await at(SEED_IDS.alexander, id)).toBe('/home');
    expect(await at(FIDDLE_IDS.organization, SEED_IDS.platformAdmin)).toBe('/home');
  });
});
