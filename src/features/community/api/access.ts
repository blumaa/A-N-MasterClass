// Who may read and moderate a community (G13, G15), and which of its channels.
// Mirrored in SQL by can_read_community() / can_read_channel() / can_moderate_channel().
// Members of a published community: anyone holding an active grant in its space (default group),
// plus the groups of their community grants (null = default). Hub community: everyone in
// the organization; admins of any space of the organization run it (G48, SQL is_hub_moderator_of): they hold
// every group no space owns, private ones too. Admins reach every community; assistant/support only the
// ones they are ticked for (space_member_communities). Staff read every channel.
// Hub space groups (G31, SQL member_groups_of / can_moderate_channel_of): buyers and staff of a space hold
// its group; its channels are moderated by that space's community.moderate staff, not by other hub moderators.
// Club groups (G32) work the same, held by staff and by members of the published club, not by buyers.
import { isHubSpace } from '@/config/platform';
import { ALWAYS_REACH, can } from '@/lib/auth/capabilities';
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import type { Repo } from '@/lib/data/repo';
import { ALL_GROUP_FEATURES, GROUP_FEATURES, type AccessGroup, type Channel, type GroupFeature, type Product } from '@/lib/data/types';

export type CommunityAccess = {
  read: boolean;
  /** Reaches the community as staff: every channel, every group. */
  staff: boolean;
  moderatePosts: boolean;
  moderateComments: boolean;
  /** Access groups the member holds (empty for staff). */
  groupIds: string[];
  /** Hub space and club groups held (G31, G32): group id -> moderates its channels. */
  spaceGroups: Record<string, boolean>;
  /** Groups whose private channels open without an invitation (admins on the hub, G48). */
  openGroups: string[];
} & Record<GroupFeature, boolean>; // feature toggles: union over the member's groups; staff always

const NO_FEATURES = Object.fromEntries(GROUP_FEATURES.map((f) => [f, false])) as Record<GroupFeature, boolean>;

export const NONE: CommunityAccess = {
  read: false,
  staff: false,
  moderatePosts: false,
  moderateComments: false,
  groupIds: [],
  spaceGroups: {},
  openGroups: [],
  ...NO_FEATURES,
};

export async function reachesAsStaff(repo: Repo, viewer: Viewer, communityId: string): Promise<boolean> {
  if (!viewer.role || !viewer.profile) return false;
  if (ALWAYS_REACH.includes(viewer.role)) return true;
  return (await repo.communityStaff(communityId)).includes(viewer.profile.id);
}

export async function communityAccess(
  repo: Repo,
  viewer: Viewer,
  community: Product,
  now: Date,
): Promise<CommunityAccess> {
  if (!viewer.profile || community.kind !== 'community' || community.spaceId !== viewer.space.id) return NONE;
  if (await reachesAsStaff(repo, viewer, community.id)) {
    return {
      ...NONE,
      read: true,
      staff: true,
      moderatePosts: viewerCan(viewer, 'community.moderate'),
      moderateComments: viewerCan(viewer, 'comments.moderate'),
      ...ALL_GROUP_FEATURES,
    };
  }
  if (community.status !== 'published') return NONE;
  const { organizationId } = viewer.space;
  const hub = isHubSpace(viewer.space);
  const [grants, groups, owned] = await Promise.all([
    repo.grants(community.spaceId, viewer.profile.id, now),
    repo.accessGroups(community.id),
    hub ? repo.ownedSpaces(viewer.profile.id) : [],
  ]);
  const hubModerator = owned.some((s) => s.organizationId === organizationId);
  const openGroups = hubModerator ? groups.filter((g) => g.spaceId === null).map((g) => g.id) : [];
  const spaceGroups = hub ? await heldSpaceGroups(repo, groups, viewer.profile.id, now) : {};
  const defaultId = groups.find((g) => g.isDefault)?.id;
  const inSpace = hub || grants.length > 0;
  const groupIds = [
    ...new Set([
      ...(inSpace ? [defaultId] : []),
      ...grants.filter((g) => g.productId === community.id && g.accessGroupId !== null).map((g) => g.accessGroupId),
      ...Object.keys(spaceGroups),
      ...openGroups,
    ]),
  ].filter((id): id is string => id !== undefined && id !== null);
  if (groupIds.length === 0) return NONE;
  const held = groups.filter((g) => groupIds.includes(g.id));
  return {
    ...NONE,
    read: true,
    moderatePosts: hubModerator,
    moderateComments: hubModerator,
    groupIds,
    spaceGroups,
    openGroups,
    ...(Object.fromEntries(GROUP_FEATURES.map((f) => [f, held.some((g) => g[f])])) as Record<GroupFeature, boolean>),
  };
}

/** Space and club groups of the hub the profile holds. Staff of the space hold both. Value: moderates. */
async function heldSpaceGroups(repo: Repo, groups: readonly AccessGroup[], profileId: string, now: Date) {
  const joined = new Set((await repo.clubsJoined(profileId)).map((m) => m.clubId));
  const inClub = async (clubId: string) => joined.has(clubId) && (await repo.product(clubId))?.status === 'published';
  const bought = async (spaceId: string) => (await repo.grants(spaceId, profileId, now)).length > 0;
  const held = await Promise.all(
    groups.map(async (g) => {
      if (g.spaceId === null) return null;
      const [entered, member] = await Promise.all([
        g.clubId === null ? bought(g.spaceId) : inClub(g.clubId),
        repo.member(g.spaceId, profileId),
      ]);
      if (!entered && !member) return null;
      return [g.id, member !== null && can(member.role, 'community.moderate')] as const;
    }),
  );
  return Object.fromEntries(held.filter((h) => h !== null)) as Record<string, boolean>;
}

export type ChannelAccess = {
  read: boolean;
  post: boolean;
  /** Hide, delete, pin posts; delete chat lines. Staff with community.moderate, or a channel moderator. */
  moderatePosts: boolean;
  /** Hide and delete comments on posts. Staff with comments.moderate, or a channel moderator. */
  moderateComments: boolean;
};

const canRead = (access: CommunityAccess, channel: Channel, invited: boolean): boolean =>
  access.read &&
  (access.staff || (access.groupIds.includes(channel.accessGroupId) && (channel.privacy === 'public' || invited || access.openGroups.includes(channel.accessGroupId))));

/** invited = member of the (private) channel; moderator = picked for it (G15). Mirrors can_moderate_channel(). */
const channelRule = (access: CommunityAccess, channel: Channel, invited: boolean, moderator: boolean): ChannelAccess => {
  const read = canRead(access, channel, invited);
  const mod = read && moderator;
  // Space group channel: that space's staff moderate, in place of the community-wide hub moderators.
  const space = access.spaceGroups[channel.accessGroupId];
  const posts = space ?? access.moderatePosts;
  const comments = space ?? access.moderateComments;
  return {
    read,
    // Read-only: only staff moderators post (feed) or send (chat); members still comment and react.
    post: read && (!channel.readOnly || posts),
    moderatePosts: read && (posts || mod),
    moderateComments: read && (comments || mod),
  };
};

const needsInvite = (access: CommunityAccess, channel: Channel): boolean =>
  access.read && !access.staff && channel.privacy === 'private' && !access.openGroups.includes(channel.accessGroupId);

const isInvited = async (repo: Repo, access: CommunityAccess, channel: Channel, profileId: string) =>
  needsInvite(access, channel) && (await repo.channelMembers(channel.id)).includes(profileId);

export async function channelAccess(
  repo: Repo,
  access: CommunityAccess,
  channel: Channel,
  profileId: string,
): Promise<ChannelAccess> {
  const invited = await isInvited(repo, access, channel, profileId);
  const askModerator = canRead(access, channel, invited) && !(access.spaceGroups[channel.accessGroupId] ?? (access.moderatePosts && access.moderateComments));
  const moderator = askModerator && (await repo.channelModerators(channel.id)).includes(profileId);
  return channelRule(access, channel, invited, moderator);
}

/** Channels the viewer reads, order kept. */
export async function readableChannels(
  repo: Repo,
  access: CommunityAccess,
  channels: readonly Channel[],
  profileId: string,
): Promise<Channel[]> {
  const read = await Promise.all(channels.map(async (c) => canRead(access, c, await isInvited(repo, access, c, profileId))));
  return channels.filter((_, i) => read[i]);
}

/** Channels the viewer moderates posts in (staff: all readable; channel moderators: theirs). */
export async function moderatedChannels(
  repo: Repo,
  access: CommunityAccess,
  channels: readonly Channel[],
  profileId: string,
): Promise<Channel[]> {
  const rules = await Promise.all(channels.map((c) => channelAccess(repo, access, c, profileId)));
  return channels.filter((_, i) => rules[i]!.moderatePosts);
}

export type ChannelScope = { channel: Channel; community: Product; access: CommunityAccess; rules: ChannelAccess };

/** A channel of the viewer's space, with the viewer's rules there. Null when missing or foreign. */
export async function channelScope(repo: Repo, viewer: Viewer, channelId: string, now: Date): Promise<ChannelScope | null> {
  const channel = await repo.channel(channelId);
  const community = channel ? await repo.product(channel.communityId) : null;
  if (!channel || !community || community.spaceId !== viewer.space.id || !viewer.profile) return null;
  const access = await communityAccess(repo, viewer, community, now);
  return { channel, community, access, rules: await channelAccess(repo, access, channel, viewer.profile.id) };
}

/** A group-scoped item (challenge, meetup) is for staff and the members of its group. */
export const reachesGroup = (access: CommunityAccess, groupId: string): boolean =>
  access.read && (access.staff || access.groupIds.includes(groupId));

/** The same viewer seen through some groups only: nothing of other groups. Null when none is in reach. */
export function accessInGroups(access: CommunityAccess, ids: readonly string[]): CommunityAccess | null {
  const groupIds = ids.filter((id) => reachesGroup(access, id));
  if (groupIds.length === 0) return null;
  const spaceGroups: Record<string, boolean> = {};
  for (const id of groupIds) {
    const held = access.staff || access.spaceGroups[id];
    if (held !== undefined) spaceGroups[id] = held;
  }
  // Staff keep reading private channels without an invitation.
  const openGroups = access.staff ? groupIds : groupIds.filter((id) => access.openGroups.includes(id));
  return { ...access, staff: false, groupIds, spaceGroups, openGroups };
}

export const accessInGroup = (access: CommunityAccess, groupId: string): CommunityAccess | null => accessInGroups(access, [groupId]);
