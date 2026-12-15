import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { DEFAULT_COMMUNITY_SETTINGS, type Product } from '@/lib/data/types';
import { communityAccess } from './access';
import { liveTopic } from '@/lib/realtime/topics';
import { communityNav } from './nav';

const NOW = new Date('2026-11-10T12:00:00Z');
let repo: FakeRepo;
let community: Product;

beforeEach(async () => {
  repo = createFakeRepo(seedDb(NOW));
  community = (await repo.product(SEED_IDS.community))!;
});

const nav = async (who: string) => {
  const viewer = (await resolveViewer(repo, 'alexander', who))!;
  return communityNav(repo, viewer, community, await communityAccess(repo, viewer, community, NOW));
};

describe('communityNav', () => {
  it('shows the group features and listens to the community and the inbox (envelope badge)', async () => {
    expect(await nav(SEED_IDS.alexanderOwner)).toEqual({
      directory: true,
      challenges: true,
      meetups: true,
      leaderboard: true,
      reports: true,
      live: [liveTopic.community(SEED_IDS.community), liveTopic.inbox(SEED_IDS.alexanderOwner)],
    });
    await repo.saveCommunitySettings({ communityId: SEED_IDS.community, ...DEFAULT_COMMUNITY_SETTINGS, leaderboard: 'off' });
    expect(await nav(SEED_IDS.alexanderOwner)).toMatchObject({ leaderboard: false });
  });

  it('shows Reports to moderators of any channel only', async () => {
    expect(await nav(SEED_IDS.student)).toMatchObject({ reports: false });
    await repo.setChannelModerator(SEED_IDS.lounge, SEED_IDS.student, true);
    expect(await nav(SEED_IDS.student)).toMatchObject({ reports: true });
  });

  it('listens to nothing for signed-out viewers', async () => {
    const viewer = (await resolveViewer(repo, 'alexander', null))!;
    const access = await communityAccess(repo, viewer, community, NOW);
    expect((await communityNav(repo, viewer, community, access)).live).toEqual([]);
  });

  it('follows the member group toggles', async () => {
    await repo.updateAccessGroup(SEED_IDS.members, { directory: false, challenges: false, meetups: false, leaderboard: false });
    expect(await nav(SEED_IDS.student)).toMatchObject({ directory: false, challenges: false, meetups: false, leaderboard: false });
  });
});
