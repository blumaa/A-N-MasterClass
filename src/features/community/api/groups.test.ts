import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { privateGroups } from './groups';

const NOW = new Date('2026-12-25T12:00:00Z');
let repo: FakeRepo;

const groups = async (who: string | null) => {
  const viewer = await resolveViewer(repo, 'alexander', who);
  return viewer && privateGroups(repo, viewer, NOW);
};

beforeEach(() => {
  repo = createFakeRepo(seedDb(NOW));
});

describe('privateGroups (Home, G35)', () => {
  it('groups the person reads outside the public access level, with where they belong', async () => {
    expect(await groups(SEED_IDS.alexanderOwner)).toEqual([]);
    const id = 'ag-space';
    repo.db.accessGroups.push({ ...repo.db.accessGroups.find((g) => g.communityId === SEED_IDS.community)!, id, title: 'Book club', isDefault: false });
    const first = repo.db.channels.find((c) => c.communityId === SEED_IDS.community);
    first!.accessGroupId = id;
    expect(await groups(SEED_IDS.alexanderOwner)).toEqual([
      { id: first!.id, title: first!.title, of: 'Book club', href: expect.stringMatching(new RegExp(`^/community/.+/channels/${first!.id}$`)) },
    ]);
  });

  it('nothing for visitors', async () => {
    expect(await groups(null)).toEqual([]);
  });
});
