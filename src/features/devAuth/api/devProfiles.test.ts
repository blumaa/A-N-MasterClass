import { describe, expect, it } from 'vitest';
import { createFakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { canSignInAs, devProfiles } from './devProfiles';

const repo = createFakeRepo(seedDb(new Date('2026-11-10T12:00:00Z')));
const space = repo.db.spaces.find((s) => s.id === SEED_IDS.alexander)!;

describe('devProfiles', () => {
  it('lists staff and students of the space with roles', async () => {
    const list = await devProfiles(repo, space);
    expect(list.map((p) => [p.displayName, p.role])).toEqual(
      expect.arrayContaining([
        ['Alexander', 'Admin'],
        ['Sam (assistant)', 'Assistant'],
        ['Robin (student)', null],
      ]),
    );
    expect(list.some((p) => p.id === SEED_IDS.natashaOwner)).toBe(false);
  });

  it('organization: everyone who joined it, buyer or not', async () => {
    const hub = repo.db.spaces.find((s) => s.id === SEED_IDS.hub)!;
    expect((await devProfiles(repo, hub)).map((p) => p.id)).toEqual(expect.arrayContaining([SEED_IDS.student, SEED_IDS.natashaOwner]));
    expect(await canSignInAs(repo, hub, SEED_IDS.student)).toBe(true);
  });

  it('platform host: only who runs the platform', async () => {
    expect(await devProfiles(repo, null)).toMatchObject([{ id: SEED_IDS.platformAdmin, role: 'Platform admin' }]);
    expect(await canSignInAs(repo, null, SEED_IDS.platformAdmin)).toBe(true);
    expect(await canSignInAs(repo, null, SEED_IDS.student)).toBe(false);
  });

  it('refuses a profile from another space', async () => {
    expect(await canSignInAs(repo, space, SEED_IDS.student)).toBe(true);
    expect(await canSignInAs(repo, space, SEED_IDS.natashaOwner)).toBe(false);
  });
});
