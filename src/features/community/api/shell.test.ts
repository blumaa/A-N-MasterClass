import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { liveTopic } from '@/lib/realtime/topics';
import { communityShell } from './shell';

const NOW = new Date('2026-11-10T12:00:00Z');
let repo: FakeRepo;

beforeEach(() => {
  repo = createFakeRepo(seedDb(NOW));
});

const viewer = (who: string | null) => resolveViewer(repo, 'alexander', who).then((v) => v!);

describe('communityShell (sections outside the forum, G30)', () => {
  it("gives readers the space's community, their access and the section flags", async () => {
    const shell = await communityShell(repo, await viewer(SEED_IDS.student), NOW);
    expect(shell?.community.id).toBe(SEED_IDS.community);
    expect(shell?.access.read).toBe(true);
    expect(shell?.nav).toEqual({
      directory: true,
      dms: { unread: 0 },
      challenges: true,
      meetups: true,
      leaderboard: true,
      reports: false,
      live: [liveTopic.community(SEED_IDS.community), liveTopic.inbox(SEED_IDS.student)],
    });
  });

  it('is null for signed-out visitors and spaces without a community', async () => {
    expect(await communityShell(repo, await viewer(null), NOW)).toBeNull();
    repo.db.products = repo.db.products.filter((p) => p.kind !== 'community');
    expect(await communityShell(repo, await viewer(SEED_IDS.student), NOW)).toBeNull();
  });
});
