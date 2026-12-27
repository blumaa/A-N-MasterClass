import { describe, expect, it } from 'vitest';
import { createFakeRepo } from './fakeRepo';
import { SEED_IDS, seedDb } from './seed';
import { FIDDLE_IDS, seedFiddle } from './seedFiddle';

describe('seedFiddle', () => {
  const repo = createFakeRepo(seedFiddle(seedDb()));

  it('is its own organization with its own community and names', async () => {
    expect((await repo.organizationSpaces(FIDDLE_IDS.organization)).map((s) => s.slug)).toEqual(['fiddle']);
    expect((await repo.organizationSpaces(SEED_IDS.hub)).map((s) => s.slug)).toEqual(['alexander', 'natasha']);
    expect((await repo.personProfile(FIDDLE_IDS.organization, SEED_IDS.student))?.displayName).toBe('Rob the fiddler');
    expect((await repo.personProfile(SEED_IDS.hub, SEED_IDS.student))?.displayName).toBe('Robin (student)');
    expect(await repo.personProfile(SEED_IDS.hub, FIDDLE_IDS.owner)).toBeNull();
  });

  it('no id is used twice', () => {
    for (const rows of [repo.db.spaces, repo.db.products, repo.db.channels, repo.db.accessGroups, repo.db.profiles]) {
      expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
    }
  });
});
