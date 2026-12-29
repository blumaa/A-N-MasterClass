// One organization never sees another's data (G45). Robin is in both, with one login.
import { beforeEach, describe, expect, it } from 'vitest';
import { dmInbox, dmThreadPage, unreadDms } from '@/features/community/api/dms';
import { notificationFeed, unreadCount } from '@/features/community/api/notifications';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { FIDDLE_IDS, seedFiddle } from '@/lib/data/fake/seedFiddle';
import { discoverCatalog } from '@/features/platform/api/catalog';
import { memberHandoffUrl } from '@/features/platform/api/handoff';
import { myThings } from '@/features/platform/api/myThings';

const NOW = new Date('2026-12-27T12:00:00Z');
const platformOrigin = 'http://localhost:3000';
const { student, hub } = SEED_IDS;
const fiddle = FIDDLE_IDS.organization;
let repo: FakeRepo;
const robin = async (slug: string) => (await resolveViewer(repo, slug, student))!;

beforeEach(() => {
  repo = createFakeRepo(seedFiddle(seedDb(NOW), NOW));
});

describe('two organizations, one login', () => {
  it('front page lists only its own spaces', async () => {
    const slugs = async (organizationId: string) =>
      (await discoverCatalog(repo, { organizationId, platformOrigin, profileId: student, now: NOW, memberPath: (k, s) => `/${k}/${s}`, imageSrc: (path) => path })).map((s) => s.slug);
    expect(await slugs(hub)).toEqual(['alexander', 'natasha']);
    expect(await slugs(fiddle)).toEqual(['fiddle']);
  });

  it('Home holds only what the person has there, clubs too', async () => {
    await repo.joinClub(FIDDLE_IDS.club, student);
    const home = async (organizationId: string) => {
      const { products } = await myThings(repo, { organizationId, platformOrigin, profileId: student, now: NOW });
      return [...products.program, ...products.club].map((p) => p.product.title);
    };
    expect(await home(fiddle)).toEqual(['Fiddle Basics', 'Tune Club']);
    expect(await home(hub)).not.toEqual(expect.arrayContaining(['Tune Club']));
    expect(await home(hub)).not.toContain('Fiddle Basics');
  });

  it('messages: a thread shows only in its own organization, also by address', async () => {
    const thread = await repo.createDmThread(FIDDLE_IDS.community, student, FIDDLE_IDS.owner);
    await repo.createMessage({ channelId: null, threadId: thread.id, authorId: FIDDLE_IDS.owner, body: 'bring rosin', createdAt: NOW });
    expect((await dmInbox(repo, await robin('fiddle'), NOW)).map((i) => i.id)).toEqual([thread.id]);
    expect(await unreadDms(repo, await robin('old-time-fiddle'), NOW)).toBe(1);
    for (const slug of ['discover', 'alexander']) {
      expect((await dmInbox(repo, await robin(slug), NOW)).map((i) => i.id)).not.toContain(thread.id);
      expect(await dmThreadPage(repo, await robin(slug), thread.id, NOW)).toBeNull();
      expect(await unreadDms(repo, await robin(slug), NOW)).toBe(0);
    }
  });

  it('notifications stay where they happened', async () => {
    repo.db.notifications.push({ id: 'n1', spaceId: fiddle, recipientId: student, actorId: FIDDLE_IDS.owner, type: 'mention', postId: 'post-fiddle-hello', stepId: null, communityId: null, createdAt: NOW, readAt: null });
    expect(await notificationFeed(repo, await robin('old-time-fiddle'), NOW)).toHaveLength(1);
    expect(await unreadCount(repo, await robin('discover'))).toBe(0);
  });

  it('hand-off: a member is signed in only on spaces of the organization they are on', async () => {
    const open = (organizationId: string, slug: string) => memberHandoffUrl(repo, platformOrigin, organizationId, slug, student, NOW, '/');
    expect(await open(fiddle, 'fiddle')).toContain('//fiddle.localhost:3000/handoff?token=');
    const before = repo.db.claimTokens.length;
    expect(await open(hub, 'fiddle')).toBeNull();
    expect(await open(hub, 'nope')).toBeNull();
    expect(repo.db.claimTokens).toHaveLength(before);
  });

  it('own name in each', async () => {
    expect((await robin('fiddle')).displayName).toBe('Rob the fiddler');
    expect((await robin('discover')).displayName).toBe('Robin (student)');
  });
});
