import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer, type Viewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { ALL_GROUP_FEATURES, type Channel, type Product } from '@/lib/data/types';
import { channelAccess, channelScope, communityAccess, readableChannels, type CommunityAccess } from './access';

const NOW = new Date('2026-11-10T12:00:00Z');
let repo: FakeRepo;
let community: Product;

beforeEach(async () => {
  repo = createFakeRepo(seedDb(NOW));
  community = (await repo.product(SEED_IDS.community))!;
});

const as = async (profileId: string | null, space = 'alexander'): Promise<Viewer> =>
  (await resolveViewer(repo, space, profileId))!;

describe('communityAccess', () => {
  it('lets grant holders read a published community, without moderation', async () => {
    expect(await communityAccess(repo, await as(SEED_IDS.student), community, NOW)).toEqual({
      read: true,
      staff: false,
      moderatePosts: false,
      moderateComments: false,
      groupIds: [SEED_IDS.members],
      spaceGroups: {},
      openGroups: [],
      ...ALL_GROUP_FEATURES,
    });
  });

  it('refuses members once the community is a draft, or the grant is revoked', async () => {
    await repo.updateProduct(community.id, { status: 'draft' });
    const draft = (await repo.product(community.id))!;
    expect((await communityAccess(repo, await as(SEED_IDS.student), draft, NOW)).read).toBe(false);
    await repo.updateProduct(community.id, { status: 'published' });
    for (const g of await repo.grants(SEED_IDS.alexander, SEED_IDS.student, NOW)) await repo.revokeGrant(g.id);
    expect((await communityAccess(repo, await as(SEED_IDS.student), community, NOW)).read).toBe(false);
  });

  it('any active grant in the space opens its community, in the default group', async () => {
    await repo.revokeGrant('grant-student-community');
    expect(await repo.activeGrant(SEED_IDS.program, SEED_IDS.student, NOW)).not.toBeNull();
    const access = await communityAccess(repo, await as(SEED_IDS.student), community, NOW);
    expect(access).toMatchObject({ read: true, staff: false, groupIds: [SEED_IDS.members] });
  });

  it('hub community: every signed-in person is a member, signed out is not', async () => {
    const open = (await repo.product(SEED_IDS.hubCommunity))!;
    const access = await communityAccess(repo, await as(SEED_IDS.natashaOwner, 'discover'), open, NOW);
    expect(access).toMatchObject({ read: true, staff: false, groupIds: [SEED_IDS.hubMembers] });
    expect((await communityAccess(repo, await as(null, 'discover'), open, NOW)).read).toBe(false);
  });

  it('hub community: owners of any space moderate (G29); other members do not', async () => {
    const open = (await repo.product(SEED_IDS.hubCommunity))!;
    expect(await communityAccess(repo, await as(SEED_IDS.natashaOwner, 'discover'), open, NOW)).toMatchObject({
      read: true,
      staff: false,
      moderatePosts: true,
      moderateComments: true,
    });
    expect(await communityAccess(repo, await as(SEED_IDS.student, 'discover'), open, NOW)).toMatchObject({
      read: true,
      moderatePosts: false,
      moderateComments: false,
    });
  });

  it('hub community: an admin of a space reads closed shared groups, not closed groups of another space (G48)', async () => {
    const open = (await repo.product(SEED_IDS.hubCommunity))!;
    const make = async (title: string, spaceId: string | null) => {
      const group = await repo.createAccessGroup({ communityId: open.id, title, spaceId });
      const closed = await repo.createChannel({ communityId: open.id, title, accessGroupId: group.id, kind: 'feed', privacy: 'private', readOnly: false });
      return (await repo.channel(closed.id))!;
    };
    const [shared, natashas] = [await make('Shared', null), await make('Natasha only', SEED_IDS.natasha)];
    const read = async (who: string, channel: typeof shared) => {
      const viewer = await as(who, 'discover');
      return (await channelAccess(repo, await communityAccess(repo, viewer, open, NOW), channel, who)).read;
    };
    expect(await read(SEED_IDS.alexanderOwner, shared)).toBe(true);
    expect(await read(SEED_IDS.alexanderOwner, natashas)).toBe(false);
    expect(await read(SEED_IDS.student, shared)).toBe(false);
  });

  it('space community: owning another space gives no moderation there', async () => {
    const other = await communityAccess(repo, await as(SEED_IDS.natashaOwner, 'alexander'), community, NOW);
    expect(other.moderatePosts).toBe(false);
  });

  it('refuses signed-out viewers and viewers of another space', async () => {
    expect((await communityAccess(repo, await as(null), community, NOW)).read).toBe(false);
    expect((await communityAccess(repo, await as(SEED_IDS.natashaOwner, 'natasha'), community, NOW)).read).toBe(false);
  });

  it('owner reaches every community, drafts too, with full moderation', async () => {
    await repo.updateProduct(community.id, { status: 'draft' });
    const draft = (await repo.product(community.id))!;
    expect(await communityAccess(repo, await as(SEED_IDS.alexanderOwner), draft, NOW)).toMatchObject({
      read: true,
      staff: true,
      moderatePosts: true,
      moderateComments: true,
      ...ALL_GROUP_FEATURES,
    });
  });

  it('assistant reaches a community only once ticked (G15)', async () => {
    expect((await communityAccess(repo, await as(SEED_IDS.assistant), community, NOW)).read).toBe(false);
    await repo.setCommunityStaff(community.id, SEED_IDS.assistant, true);
    expect(await communityAccess(repo, await as(SEED_IDS.assistant), community, NOW)).toMatchObject({
      read: true,
      staff: true,
      moderatePosts: true,
      moderateComments: true,
    });
  });

  it('refuses products that are not communities', async () => {
    const program = (await repo.product(SEED_IDS.program))!;
    expect((await communityAccess(repo, await as(SEED_IDS.alexanderOwner), program, NOW)).read).toBe(false);
  });

  it('joins every group the member holds a grant for; features are the union of those groups', async () => {
    const vip = await repo.createAccessGroup({ communityId: community.id, title: 'VIP' });
    await repo.updateAccessGroup(vip.id, { directory: false, dms: false, challenges: false, leaderboard: true });
    await repo.updateAccessGroup(SEED_IDS.members, { directory: false, leaderboard: false, meetups: false });
    await repo.createGrant({ productId: community.id, profileId: SEED_IDS.student, source: 'manual', orderId: null, accessGroupId: vip.id });
    const access = await communityAccess(repo, await as(SEED_IDS.student), community, NOW);
    expect(access.groupIds.toSorted()).toEqual([SEED_IDS.members, vip.id].toSorted());
    expect(access).toMatchObject({ directory: false, dms: true, challenges: true, meetups: true, leaderboard: true });
  });

  it('a grant for an extra group adds that group on top of the default group', async () => {
    const vip = await repo.createAccessGroup({ communityId: community.id, title: 'VIP' });
    await repo.revokeGrant('grant-student-community');
    await repo.createGrant({ productId: community.id, profileId: SEED_IDS.student, source: 'manual', orderId: null, accessGroupId: vip.id });
    expect((await communityAccess(repo, await as(SEED_IDS.student), community, NOW)).groupIds).toEqual([SEED_IDS.members, vip.id]);
  });
});

const member: CommunityAccess = {
  read: true,
  staff: false,
  moderatePosts: false,
  moderateComments: false,
  groupIds: [SEED_IDS.members],
  spaceGroups: {},
  openGroups: [],
  ...ALL_GROUP_FEATURES,
};
const owner: CommunityAccess = { ...member, staff: true, moderatePosts: true, moderateComments: true, groupIds: [] };

const R = (read: boolean, post: boolean, moderate = false) => ({ read, post, moderatePosts: moderate, moderateComments: moderate });

describe('channelAccess', () => {
  it('members read and post in public channels of their group', async () => {
    const general = (await repo.channel(SEED_IDS.general))!;
    expect(await channelAccess(repo, member, general, SEED_IDS.student)).toEqual(R(true, true));
  });

  it('read-only channels: members read, only moderators post', async () => {
    const announcements = (await repo.channel(SEED_IDS.announcements))!;
    expect(await channelAccess(repo, member, announcements, SEED_IDS.student)).toEqual(R(true, false));
    expect(await channelAccess(repo, owner, announcements, SEED_IDS.alexanderOwner)).toEqual(R(true, true, true));
  });

  it('channels of another group are closed to members, open to staff', async () => {
    const vip = await repo.createAccessGroup({ communityId: community.id, title: 'VIP' });
    const backstage = await repo.createChannel({ communityId: community.id, accessGroupId: vip.id, title: 'Backstage', kind: 'feed', privacy: 'public', readOnly: false });
    expect(await channelAccess(repo, member, backstage, SEED_IDS.student)).toEqual(R(false, false));
    expect(await channelAccess(repo, owner, backstage, SEED_IDS.alexanderOwner)).toEqual(R(true, true, true));
  });

  it('private channels: only invited members of the group', async () => {
    const circle = await repo.createChannel({
      communityId: community.id,
      accessGroupId: SEED_IDS.members,
      title: 'Inner circle',
      kind: 'feed',
      privacy: 'private',
      readOnly: false,
    });
    expect((await channelAccess(repo, member, circle, SEED_IDS.student)).read).toBe(false);
    await repo.setChannelMember(circle.id, SEED_IDS.student, true);
    expect(await channelAccess(repo, member, circle, SEED_IDS.student)).toEqual(R(true, true));
  });

  it('nothing without community read', async () => {
    const general = (await repo.channel(SEED_IDS.general))!;
    expect(await channelAccess(repo, { ...member, read: false }, general, SEED_IDS.student)).toEqual(R(false, false));
  });

  it('channel moderators moderate their channel only, and only while they read it', async () => {
    const general = (await repo.channel(SEED_IDS.general))!;
    const announcements = (await repo.channel(SEED_IDS.announcements))!;
    await repo.setChannelModerator(general.id, SEED_IDS.student, true);
    await repo.setChannelModerator(announcements.id, SEED_IDS.student, true);
    expect(await channelAccess(repo, member, general, SEED_IDS.student)).toEqual(R(true, true, true));
    // Read-only stays staff-only for posting.
    expect(await channelAccess(repo, member, announcements, SEED_IDS.student)).toEqual({ ...R(true, false, true) });
    expect(await channelAccess(repo, member, (await repo.channel(SEED_IDS.lounge))!, SEED_IDS.student)).toEqual(R(true, true));
    expect(await channelAccess(repo, { ...member, read: false }, general, SEED_IDS.student)).toEqual(R(false, false));
  });
});

describe('hub space groups (G31)', () => {
  let hub: Product;
  let alexGroup: string;
  let natashaGroup: string;
  let porch: Channel;

  beforeEach(async () => {
    hub = (await repo.product(SEED_IDS.hubCommunity))!;
    alexGroup = (await repo.createAccessGroup({ communityId: hub.id, title: 'Alexander', spaceId: SEED_IDS.alexander })).id;
    natashaGroup = (await repo.createAccessGroup({ communityId: hub.id, title: 'Natasha', spaceId: SEED_IDS.natasha })).id;
    porch = await repo.createChannel({ communityId: hub.id, accessGroupId: alexGroup, title: 'Porch', kind: 'feed', privacy: 'public', readOnly: false });
  });

  const inHub = async (profileId: string) => communityAccess(repo, await as(profileId, 'discover'), hub, NOW);
  const porchRules = async (profileId: string) => channelAccess(repo, await inHub(profileId), porch, profileId);

  it('buyers of a space hold its group, not the groups of other spaces', async () => {
    const access = await inHub(SEED_IDS.student);
    expect(access.groupIds).toEqual([SEED_IDS.hubMembers, alexGroup]);
    expect(access.groupIds).not.toContain(natashaGroup);
    expect(await porchRules(SEED_IDS.student)).toEqual(R(true, true));
  });

  it('staff of the space hold its group; community.moderate staff moderate its channels', async () => {
    expect((await inHub(SEED_IDS.alexanderOwner)).spaceGroups).toEqual({ [alexGroup]: true });
    expect(await porchRules(SEED_IDS.alexanderOwner)).toEqual(R(true, true, true));
    expect(await porchRules(SEED_IDS.assistant)).toEqual(R(true, true, true));
  });

  it('owners of other spaces moderate public hub channels, not space group channels', async () => {
    expect(await porchRules(SEED_IDS.natashaOwner)).toEqual(R(false, false));
    await repo.createGrant({ productId: SEED_IDS.program, profileId: SEED_IDS.natashaOwner, source: 'manual', orderId: null, accessGroupId: null });
    expect(await porchRules(SEED_IDS.natashaOwner)).toEqual(R(true, true));
    const general = (await repo.channel(SEED_IDS.hubGeneral))!;
    expect(await channelAccess(repo, await inHub(SEED_IDS.natashaOwner), general, SEED_IDS.natashaOwner)).toEqual(R(true, true, true));
  });

  it('revoked grants close the space group', async () => {
    for (const g of await repo.grants(SEED_IDS.alexander, SEED_IDS.student, NOW)) await repo.revokeGrant(g.id);
    expect((await inHub(SEED_IDS.student)).groupIds).toEqual([SEED_IDS.hubMembers]);
  });
});

describe('club groups (G32)', () => {
  let hub: Product;
  let club: Product;
  let clubGroup: string;
  let channel: Channel;

  beforeEach(async () => {
    hub = (await repo.product(SEED_IDS.hubCommunity))!;
    club = await repo.createProduct({ spaceId: SEED_IDS.alexander, kind: 'club', slug: 'book-club', title: 'Book club' });
    await repo.updateProduct(club.id, { status: 'published' });
    clubGroup = (await repo.accessGroups(hub.id)).find((g) => g.clubId === club.id)!.id;
    channel = (await repo.channels(hub.id)).find((c) => c.accessGroupId === clubGroup)!;
  });

  const rules = async (profileId: string) =>
    channelAccess(repo, await communityAccess(repo, await as(profileId, 'discover'), hub, NOW), channel, profileId);

  it('a purchase in the space is not club membership; joining opens, leaving closes', async () => {
    expect(await rules(SEED_IDS.student)).toEqual(R(false, false));
    await repo.joinClub(club.id, SEED_IDS.student);
    expect(await rules(SEED_IDS.student)).toEqual(R(true, true));
    await repo.leaveClub(club.id, SEED_IDS.student);
    expect(await rules(SEED_IDS.student)).toEqual(R(false, false));
  });

  it('members of a draft club are out; staff of the space stay and moderate', async () => {
    await repo.joinClub(club.id, SEED_IDS.student);
    await repo.updateProduct(club.id, { status: 'draft' });
    expect(await rules(SEED_IDS.student)).toEqual(R(false, false));
    expect(await rules(SEED_IDS.alexanderOwner)).toEqual(R(true, true, true));
  });

  it('owners of other spaces join as plain members', async () => {
    expect(await rules(SEED_IDS.natashaOwner)).toEqual(R(false, false));
    await repo.joinClub(club.id, SEED_IDS.natashaOwner);
    expect(await rules(SEED_IDS.natashaOwner)).toEqual(R(true, true));
  });
});

describe('readableChannels', () => {
  it('keeps the order and drops channels the viewer cannot read', async () => {
    const vip = await repo.createAccessGroup({ communityId: community.id, title: 'VIP' });
    await repo.createChannel({ communityId: community.id, accessGroupId: vip.id, title: 'Backstage', kind: 'feed', privacy: 'public', readOnly: false });
    const all = await repo.channels(community.id);
    expect((await readableChannels(repo, member, all, SEED_IDS.student)).map((c) => c.title)).toEqual([
      'General',
      'Announcements',
      'Lounge',
    ]);
    expect(await readableChannels(repo, owner, all, SEED_IDS.alexanderOwner)).toHaveLength(4);
  });
});

describe('channelScope', () => {
  it('resolves channel, community, access and rules in the viewer space only', async () => {
    const found = await channelScope(repo, await as(SEED_IDS.student), SEED_IDS.general, NOW);
    expect(found).toMatchObject({ channel: { id: SEED_IDS.general }, community: { id: SEED_IDS.community }, rules: { read: true } });
    expect(await channelScope(repo, await as(SEED_IDS.student, 'natasha'), SEED_IDS.general, NOW)).toBeNull();
    expect(await channelScope(repo, await as(SEED_IDS.student), 'nope', NOW)).toBeNull();
  });
});
