import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer, type Viewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import type { CommunitySettingsPatch } from '@/lib/data/repo';
import { DEFAULT_COMMUNITY_SETTINGS } from '@/lib/data/types';
import { editCommunity, studioCommunities, studioCommunity, studioSpaceChannels, type StudioCommunityCommand } from './studio';

const NOW = new Date('2026-11-10T12:00:00Z');
let repo: FakeRepo;

beforeEach(() => {
  repo = createFakeRepo(seedDb(NOW));
});

const as = async (profileId: string | null, space = 'alexander'): Promise<Viewer> =>
  (await resolveViewer(repo, space, profileId))!;
const run = async (who: string | null, cmd: StudioCommunityCommand, space = 'alexander') =>
  editCommunity(repo, await as(who, space), cmd);
const createdId = (r: Awaited<ReturnType<typeof run>>): string => {
  if (!r.ok || !r.id) throw new Error(`expected created id, got ${JSON.stringify(r)}`);
  return r.id;
};
const OWNER = SEED_IDS.alexanderOwner;
const FEED = { kind: 'feed', privacy: 'public', readOnly: false } as const;

describe('studioCommunities', () => {
  it('lists communities the editor reaches; null without products.edit', async () => {
    expect((await studioCommunities(repo, await as(SEED_IDS.alexanderOwner)))?.map((c) => c.id)).toEqual([SEED_IDS.community]);
    expect(await studioCommunities(repo, await as(SEED_IDS.assistant))).toEqual([]);
    await repo.setCommunityStaff(SEED_IDS.community, SEED_IDS.assistant, true);
    expect((await studioCommunities(repo, await as(SEED_IDS.assistant)))?.length).toBe(1);
    expect(await studioCommunities(repo, await as(SEED_IDS.student))).toBeNull();
  });
});

describe('studioCommunity', () => {
  it('returns channels and the tickable staff', async () => {
    const view = await studioCommunity(repo, await as(SEED_IDS.alexanderOwner), SEED_IDS.community);
    expect(view?.channels.map((c) => c.title)).toEqual(['General', 'Announcements', 'Lounge']);
    expect(view?.groups.map((g) => g.title)).toEqual(['Members']);
    expect(view?.settings).toEqual({ communityId: SEED_IDS.community, ...DEFAULT_COMMUNITY_SETTINGS });
    expect(view?.members).toEqual([
      { id: SEED_IDS.alexanderOwner, name: expect.any(String), staff: true },
      { id: SEED_IDS.student, name: 'Robin (student)', staff: false },
    ]);
    expect(view?.channelMembers).toEqual({});
    expect(view?.canManageStaff).toBe(true);
    expect(view?.staff).toEqual([{ profileId: SEED_IDS.assistant, name: 'Sam (assistant)', role: 'assistant', ticked: false }]);
  });

  it('is null for programs, other spaces and staff who do not reach it', async () => {
    expect(await studioCommunity(repo, await as(SEED_IDS.alexanderOwner), SEED_IDS.program)).toBeNull();
    expect(await studioCommunity(repo, await as(SEED_IDS.natashaOwner, 'natasha'), SEED_IDS.community)).toBeNull();
    expect(await studioCommunity(repo, await as(SEED_IDS.assistant), SEED_IDS.community)).toBeNull();
  });
});

describe('editCommunity', () => {
  it('manages channels; refuses deleting the last one', async () => {
    const id = createdId(await run(OWNER, { op: 'createChannel', communityId: SEED_IDS.community, title: 'Wins', ...FEED }));
    expect(await repo.channel(id)).toMatchObject({ accessGroupId: SEED_IDS.members, kind: 'feed' });
    expect((await run(OWNER, { op: 'moveChannel', channelId: id, direction: 'up' })).ok).toBe(true);
    expect((await repo.channels(SEED_IDS.community)).map((c) => c.title)).toEqual(['General', 'Announcements', 'Wins', 'Lounge']);
    await run(OWNER, { op: 'updateChannel', channelId: id, patch: { readOnly: true, privacy: 'private' } });
    expect(await repo.channel(id)).toMatchObject({ readOnly: true, privacy: 'private' });
    for (const channelId of [id, SEED_IDS.announcements, SEED_IDS.lounge]) await run(OWNER, { op: 'deleteChannel', channelId });
    expect(await run(OWNER, { op: 'deleteChannel', channelId: SEED_IDS.general })).toMatchObject({ ok: false, error: 'invalid' });
  });

  it('creates channels in a chosen group of the same community only', async () => {
    const vip = createdId(await run(OWNER, { op: 'createGroup', communityId: SEED_IDS.community, title: 'VIP' }));
    const chat = { op: 'createChannel', communityId: SEED_IDS.community, title: 'VIP chat', kind: 'chat', privacy: 'public', readOnly: false } as const;
    const id = createdId(await run(OWNER, { ...chat, accessGroupId: vip }));
    expect(await repo.channel(id)).toMatchObject({ accessGroupId: vip, kind: 'chat' });
    const other = await repo.createProduct({ spaceId: SEED_IDS.natasha, kind: 'community', slug: 'o', title: 'O' });
    const [otherGroup] = await repo.accessGroups(other.id);
    expect(await run(OWNER, { ...chat, accessGroupId: otherGroup!.id })).toMatchObject({ error: 'invalid' });
  });

  it('manages access groups; the default and used groups stay', async () => {
    const vip = createdId(await run(OWNER, { op: 'createGroup', communityId: SEED_IDS.community, title: 'VIP' }));
    expect((await run(OWNER, { op: 'updateGroup', groupId: vip, patch: { title: 'Inner', dms: false } })).ok).toBe(true);
    expect(await repo.accessGroup(vip)).toMatchObject({ title: 'Inner', dms: false, directory: true });
    expect(await run(OWNER, { op: 'deleteGroup', groupId: SEED_IDS.members })).toMatchObject({ error: 'invalid' });
    expect((await run(OWNER, { op: 'deleteGroup', groupId: vip })).ok).toBe(true);
    expect(await run(SEED_IDS.natashaOwner, { op: 'deleteGroup', groupId: SEED_IDS.members }, 'natasha')).toEqual({
      ok: false,
      error: 'not_found',
    });
  });

  it('adds members of the community to private channels only', async () => {
    const add = { op: 'setChannelMember', channelId: SEED_IDS.general, profileId: SEED_IDS.student, on: true } as const;
    expect(await run(OWNER, add)).toMatchObject({ error: 'invalid' });
    await repo.updateChannel(SEED_IDS.general, { privacy: 'private' });
    expect((await run(OWNER, add)).ok).toBe(true);
    expect(await repo.channelMembers(SEED_IDS.general)).toEqual([SEED_IDS.student]);
    expect(await run(OWNER, { ...add, profileId: SEED_IDS.assistant })).toMatchObject({ error: 'invalid' });
    const view = await studioCommunity(repo, await as(OWNER), SEED_IDS.community);
    expect(view?.channelMembers).toEqual({ [SEED_IDS.general]: [SEED_IDS.student] });
  });

  it('picks trusted members as channel moderators; staff with community.moderate only', async () => {
    const pick = { op: 'setChannelModerator', channelId: SEED_IDS.general, profileId: SEED_IDS.student, on: true } as const;
    expect(await run(SEED_IDS.student, pick)).toEqual({ ok: false, error: 'forbidden' });
    expect((await run(OWNER, pick)).ok).toBe(true);
    expect(await repo.channelModerators(SEED_IDS.general)).toEqual([SEED_IDS.student]);
    expect(await run(OWNER, { ...pick, profileId: OWNER })).toMatchObject({ error: 'invalid' });
    expect(await run(OWNER, { ...pick, profileId: SEED_IDS.natashaOwner })).toMatchObject({ error: 'invalid' });
    const view = await studioCommunity(repo, await as(OWNER), SEED_IDS.community);
    expect(view?.channelModerators[SEED_IDS.general]).toEqual([SEED_IDS.student]);
    expect(view?.channelModerators[SEED_IDS.lounge]).toEqual([]);
    expect(view?.canModerate).toBe(true);
    expect((await run(OWNER, { ...pick, on: false })).ok).toBe(true);
    expect(await repo.channelModerators(SEED_IDS.general)).toEqual([]);
  });

  it('puts members on post approval; staff with community.moderate only', async () => {
    const on = { op: 'setPostApproval', communityId: SEED_IDS.community, profileId: SEED_IDS.student, on: true } as const;
    expect(await run(SEED_IDS.student, on)).toEqual({ ok: false, error: 'forbidden' });
    expect((await run(OWNER, on)).ok).toBe(true);
    expect(await repo.postApprovalMembers(SEED_IDS.community)).toEqual([SEED_IDS.student]);
    expect(await run(OWNER, { ...on, profileId: OWNER })).toMatchObject({ error: 'invalid' });
    expect((await studioCommunity(repo, await as(OWNER), SEED_IDS.community))?.approvalMembers).toEqual([SEED_IDS.student]);
    expect((await run(OWNER, { ...on, on: false })).ok).toBe(true);
    expect(await repo.postApprovalMembers(SEED_IDS.community)).toEqual([]);
  });

  it('merges settings patches, point values per reason', async () => {
    const save = (patch: CommunitySettingsPatch) => run(OWNER, { op: 'saveSettings', communityId: SEED_IDS.community, patch });
    expect((await save({ dmsEnabled: false })).ok).toBe(true);
    expect((await save({ pointValues: { comment: 5 } })).ok).toBe(true);
    expect((await save({ leaderboard: 'staff', pointValues: { dm: 0 } })).ok).toBe(true);
    expect(await repo.communitySettings(SEED_IDS.community)).toEqual({
      communityId: SEED_IDS.community,
      ...DEFAULT_COMMUNITY_SETTINGS,
      dmsEnabled: false,
      leaderboard: 'staff',
      pointValues: { comment: 5, dm: 0 },
    });
  });

  it('ticks staff only with staff.manage, only assistant/support', async () => {
    const tick = { op: 'setStaff', communityId: SEED_IDS.community, profileId: SEED_IDS.assistant, on: true } as const;
    await repo.setCommunityStaff(SEED_IDS.community, SEED_IDS.assistant, true);
    expect(await run(SEED_IDS.assistant, { ...tick, on: false })).toEqual({ ok: false, error: 'forbidden' });
    expect((await run(SEED_IDS.alexanderOwner, { ...tick, on: false })).ok).toBe(true);
    expect(await repo.communityStaff(SEED_IDS.community)).toEqual([]);
    expect(await run(SEED_IDS.alexanderOwner, { ...tick, profileId: SEED_IDS.alexanderOwner })).toMatchObject({ error: 'invalid' });
  });

  it('refuses rows of other spaces and non-editors', async () => {
    const cmd: StudioCommunityCommand = { op: 'updateCommunity', communityId: SEED_IDS.community, patch: { title: 'X' } };
    expect(await run(SEED_IDS.natashaOwner, cmd, 'natasha')).toEqual({ ok: false, error: 'not_found' });
    expect(await run(SEED_IDS.student, cmd)).toEqual({ ok: false, error: 'forbidden' });
    expect(await run(SEED_IDS.assistant, cmd)).toEqual({ ok: false, error: 'not_found' });
    expect((await run(SEED_IDS.alexanderOwner, cmd)).ok).toBe(true);
  });
});

describe('space channels in the hub (G31)', () => {
  const NATASHA = SEED_IDS.natashaOwner;
  const porch = { op: 'createSpaceChannel', title: 'Porch', kind: 'feed', readOnly: false } as const;
  const asNatasha = (cmd: StudioCommunityCommand) => run(NATASHA, cmd, 'natasha');
  const listed = async () => (await studioSpaceChannels(repo, await as(NATASHA, 'natasha')))?.channels.map((c) => c.title);

  it('lists none until the first channel; null without products.edit or in the hub', async () => {
    expect(await listed()).toEqual([]);
    expect(await studioSpaceChannels(repo, await as(SEED_IDS.student))).toBeNull();
    repo.db.members.push({ spaceId: SEED_IDS.hub, profileId: OWNER, role: 'owner' });
    expect(await studioSpaceChannels(repo, await as(OWNER, 'discover'))).toBeNull();
  });

  it('first channel makes the space group in the hub; later ones reuse it', async () => {
    const one = createdId(await asNatasha(porch));
    const two = createdId(await asNatasha({ ...porch, title: 'Jam', kind: 'chat' }));
    const [a, b] = [await repo.channel(one), await repo.channel(two)];
    expect(a).toMatchObject({ communityId: SEED_IDS.hubCommunity, privacy: 'public', kind: 'feed' });
    expect(b?.accessGroupId).toBe(a?.accessGroupId);
    expect(await repo.accessGroup(a!.accessGroupId)).toMatchObject({ spaceId: SEED_IDS.natasha, title: 'Natasha', isDefault: false });
    expect(await listed()).toEqual(['Porch', 'Jam']);
  });

  it('club channels are not space channels (G32)', async () => {
    await repo.createProduct({ spaceId: SEED_IDS.natasha, kind: 'club', slug: 'book-club', title: 'Book club' });
    expect(await listed()).toEqual([]);
    await asNatasha(porch);
    expect(await listed()).toEqual(['Porch']);
  });

  it('staff rename, reorder and delete their own channels', async () => {
    const one = createdId(await asNatasha(porch));
    const two = createdId(await asNatasha({ ...porch, title: 'Jam' }));
    expect((await asNatasha({ op: 'updateChannel', channelId: one, patch: { title: 'Front Porch' } })).ok).toBe(true);
    expect((await asNatasha({ op: 'moveChannel', channelId: two, direction: 'up' })).ok).toBe(true);
    expect(await listed()).toEqual(['Jam', 'Front Porch']);
    expect((await asNatasha({ op: 'deleteChannel', channelId: two })).ok).toBe(true);
    expect(await listed()).toEqual(['Front Porch']);
  });

  it('refuses other spaces, hub channels, members and the hub itself', async () => {
    const one = createdId(await asNatasha(porch));
    const rename = { op: 'updateChannel', channelId: one, patch: { title: 'X' } } as const;
    expect(await run(OWNER, rename)).toEqual({ ok: false, error: 'not_found' });
    expect(await asNatasha({ ...rename, channelId: SEED_IDS.hubGeneral })).toEqual({ ok: false, error: 'not_found' });
    expect(await run(SEED_IDS.student, porch)).toEqual({ ok: false, error: 'forbidden' });
    repo.db.members.push({ spaceId: SEED_IDS.hub, profileId: OWNER, role: 'owner' });
    expect(await run(OWNER, porch, 'discover')).toMatchObject({ ok: false, error: 'invalid' });
  });
});

describe('shared community on the hub (G48)', () => {
  const NATASHA = SEED_IDS.natashaOwner;
  const HUB = SEED_IDS.hubCommunity;
  const NOT_FOUND = { ok: false, error: 'not_found' };
  const shared = (cmd: StudioCommunityCommand) => run(OWNER, cmd, 'discover');
  let natashas: string;

  beforeEach(async () => {
    natashas = createdId(await run(NATASHA, { op: 'createSpaceChannel', title: 'Porch', kind: 'feed', readOnly: false }, 'natasha'));
  });

  it('shows shared groups, not those a space owns; no published switch', async () => {
    const viewer = await as(OWNER, 'discover');
    expect((await studioCommunities(repo, viewer))?.map((c) => c.id)).toEqual([HUB]);
    const view = await studioCommunity(repo, viewer, HUB);
    expect(view?.channels.map((c) => c.id)).toContain(SEED_IDS.hubGeneral);
    expect(view?.channels.map((c) => c.id)).not.toContain(natashas);
    expect(view?.groups.every((g) => g.spaceId === null)).toBe(true);
    expect(view?.canPublish).toBe(false);
    expect(await studioCommunities(repo, await as(SEED_IDS.assistant, 'discover'))).toBeNull();
  });

  it('edits the community and shared groups, never its published state', async () => {
    expect((await shared({ op: 'updateCommunity', communityId: HUB, patch: { title: 'Ours' } })).ok).toBe(true);
    expect((await repo.product(HUB))?.title).toBe('Ours');
    expect(await shared({ op: 'updateCommunity', communityId: HUB, patch: { status: 'draft' } })).toEqual({ ok: false, error: 'forbidden' });
    expect((await shared({ op: 'updateChannel', channelId: SEED_IDS.hubGeneral, patch: { title: 'Hall' } })).ok).toBe(true);
  });

  it('does not touch groups another space owns', async () => {
    const group = (await repo.channel(natashas))!.accessGroupId;
    expect(await shared({ op: 'updateChannel', channelId: natashas, patch: { title: 'X' } })).toEqual(NOT_FOUND);
    expect(await shared({ op: 'deleteChannel', channelId: natashas })).toEqual(NOT_FOUND);
    expect(await shared({ op: 'updateGroup', groupId: group, patch: { title: 'X' } })).toEqual(NOT_FOUND);
    expect(await shared({ op: 'createChannel', communityId: HUB, title: 'Into', accessGroupId: group, ...FEED })).toEqual(NOT_FOUND);
  });
});
