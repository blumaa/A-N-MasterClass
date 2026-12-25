import { channelFolder } from '@/lib/storage/communityFiles';
import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer, type Viewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { formatMentionToken } from '@/lib/mentions/markup';
import { readsAsVisitor, visitorCommunityPage, visitorPostPage } from './visitor';

const NOW = new Date('2026-11-10T12:00:00Z');
const HUB = 'discover-kinbaku';
let repo: FakeRepo;

beforeEach(async () => {
  repo = createFakeRepo(seedDb(NOW));
  await repo.ensureSpaceProfile({ spaceId: SEED_IDS.hub, profileId: SEED_IDS.student, displayName: 'Robin Lastname' });
  await repo.ensureSpaceProfile({ spaceId: SEED_IDS.hub, profileId: SEED_IDS.assistant, displayName: 'Sam Lastname' });
});

/** Never sent to a visitor. */
const SECRETS = ['Lastname', SEED_IDS.student, SEED_IDS.assistant];

const as = async (profileId: string | null, space = 'discover'): Promise<Viewer> => (await resolveViewer(repo, space, profileId))!;

const post = (body: string, channelId: string = SEED_IDS.hubGeneral) =>
  repo.createPost({ channelId, authorId: SEED_IDS.student, body, createdAt: NOW });

const comment = (targetId: string, body: string, parentId: string | null = null) =>
  repo.createComment({ spaceId: SEED_IDS.hub, targetType: 'post', targetId, parentId, authorId: SEED_IDS.assistant, body, createdAt: NOW });

const group = (over: Partial<Parameters<FakeRepo['createChannel']>[0]>) =>
  repo.createChannel({
    communityId: SEED_IDS.hubCommunity,
    accessGroupId: SEED_IDS.hubMembers,
    title: 'Extra',
    kind: 'feed',
    privacy: 'public',
    readOnly: false,
    ...over,
  });

const open = async (channelId: string | null = null) => {
  const page = await visitorCommunityPage(repo, await as(null), HUB, channelId);
  if (page?.kind !== 'open') throw new Error('not open');
  return page;
};

describe('readsAsVisitor', () => {
  it('only signed out, only in Discover', async () => {
    expect(readsAsVisitor(await as(null))).toBe(true);
    expect(readsAsVisitor(await as(SEED_IDS.student))).toBe(false);
    expect(readsAsVisitor(await as(null, 'alexander'))).toBe(false);
  });
});

describe('visitorCommunityPage', () => {
  it('shows posts with first names only, no ids of people, nothing to do', async () => {
    const p = await post(`hi ${formatMentionToken('Sam Lastname', SEED_IDS.assistant)}`);
    await comment(p.id, 'yes');
    const page = await open();
    expect(page.posts).toMatchObject([
      { body: 'hi @Sam', author: { id: '', name: 'Robin' }, commentCount: 1, canDelete: false, mine: false, photos: [] },
    ]);
    expect(page.rules).toEqual({ read: true, post: false, moderatePosts: false, moderateComments: false });
    expect(page.members).toEqual([]);
    const sent = JSON.stringify(page);
    for (const secret of SECRETS) expect(sent).not.toContain(secret);
  });

  it('counts photos instead of linking them', async () => {
    const p = await post('look');
    await repo.addPostPhotos(p.id, [{ path: `${channelFolder(SEED_IDS.hub, SEED_IDS.hubCommunity, SEED_IDS.hubGeneral)}a.jpg`, thumbPath: null }]);
    expect((await open()).posts[0]).toMatchObject({ photos: [], memberPhotos: 1 });
  });

  it('leaves out hidden, waiting and rejected posts', async () => {
    const [a, b, c] = [await post('hidden'), await post('waiting'), await post('rejected')];
    await repo.updatePost(a.id, { hiddenAt: NOW });
    await repo.updatePost(b.id, { status: 'pending' });
    await repo.updatePost(c.id, { status: 'rejected' });
    expect((await open()).posts).toEqual([]);
  });

  it('lists only public feed groups everyone gets', async () => {
    const own = await repo.createAccessGroup({ communityId: SEED_IDS.hubCommunity, title: 'Paid' });
    const closed = [await group({ kind: 'chat' }), await group({ privacy: 'private' }), await group({ accessGroupId: own.id })];
    const shown = await group({ title: 'News' });
    const page = await open(shown.id);
    expect(page.channel.id).toBe(shown.id);
    expect(page.sections.flatMap((s) => s.channels.map((c) => c.id))).toEqual([SEED_IDS.hubGeneral, shown.id]);
    for (const c of closed) expect(await visitorCommunityPage(repo, await as(null), HUB, c.id)).toBeNull();
  });

  it('nothing for a signed-in person, another space or a draft', async () => {
    expect(await visitorCommunityPage(repo, await as(SEED_IDS.student), HUB, null)).toBeNull();
    expect(await visitorCommunityPage(repo, await as(null, 'alexander'), 'community', null)).toBeNull();
    await repo.updateProduct(SEED_IDS.hubCommunity, { status: 'draft' });
    expect(await visitorCommunityPage(repo, await as(null), HUB, null)).toBeNull();
  });
});

describe('visitorPostPage', () => {
  const read = async (id: string) => visitorPostPage(repo, await as(null), HUB, id);

  it('shows the post and its visible replies, first names only', async () => {
    const p = await post('hello');
    const top = await comment(p.id, `ask ${formatMentionToken('Robin Lastname', SEED_IDS.student)}`);
    await comment(p.id, 'reply', top.id);
    const bad = await comment(p.id, 'bad');
    await repo.updateComment(bad.id, { hiddenAt: NOW });
    const page = (await read(p.id))!;
    expect(page.post).toMatchObject({ body: 'hello', author: { id: '', name: 'Robin' }, commentCount: 2 });
    expect(page.comments).toMatchObject([
      { body: 'ask @Robin', author: { id: '', name: 'Sam' }, replies: [{ body: 'reply', author: { id: '', name: 'Sam' } }] },
    ]);
    const sent = JSON.stringify(page);
    for (const secret of SECRETS) expect(sent).not.toContain(secret);
  });

  it('nothing for posts a visitor may not read', async () => {
    const hidden = await post('hidden');
    await repo.updatePost(hidden.id, { hiddenAt: NOW });
    const inPrivate = await post('private', (await group({ privacy: 'private' })).id);
    const elsewhere = await post('space', SEED_IDS.general);
    for (const p of [hidden, inPrivate, elsewhere]) expect(await read(p.id)).toBeNull();
    expect(await read('nope')).toBeNull();
  });
});
