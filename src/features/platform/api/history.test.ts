import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { FIDDLE_IDS, seedFiddle } from '@/lib/data/fake/seedFiddle';
import type { ChangeLogEntry } from '@/lib/data/types';
import { history } from './history';

let repo: FakeRepo;
const row = (id: string, organizationId: string, spaceId: string | null, day: number): ChangeLogEntry => ({
  id,
  organizationId,
  spaceId,
  actorId: null,
  actorName: 'Ann',
  byPlatform: false,
  action: 'changed',
  what: 'pages',
  label: id,
  changes: [],
  createdAt: new Date(Date.UTC(2026, 11, day)),
});

beforeEach(() => {
  repo = createFakeRepo(seedFiddle(seedDb()));
  const { hub, alexander } = SEED_IDS;
  repo.db.changeLog.push(
    row('shared', hub, hub, 1),
    row('gone space', hub, null, 3),
    row('alexander', hub, alexander, 2),
    row('fiddle', FIDDLE_IDS.organization, FIDDLE_IDS.organization, 4),
  );
});

const seen = async (slug: string, profileId: string) => (await history(repo, await resolveViewer(repo, slug, profileId)))?.map((c) => c.id);

describe('history (G47)', () => {
  it('hub: shared changes, newest first, for every admin of the organization', async () => {
    expect(await seen('discover', SEED_IDS.alexanderOwner)).toEqual(['gone space', 'shared']);
    expect(await seen('discover', SEED_IDS.natashaOwner)).toEqual(['gone space', 'shared']);
  });

  it('space: only its own admin sees what was changed there', async () => {
    expect(await seen('alexander', SEED_IDS.alexanderOwner)).toEqual(['alexander']);
    expect(await seen('alexander', SEED_IDS.natashaOwner)).toBeUndefined();
  });

  it('never another organization, never a member', async () => {
    expect(await seen('old-time-fiddle', FIDDLE_IDS.owner)).toEqual(['fiddle']);
    expect(await seen('discover', FIDDLE_IDS.owner)).toBeUndefined();
    expect(await seen('discover', SEED_IDS.student)).toBeUndefined();
  });
});
