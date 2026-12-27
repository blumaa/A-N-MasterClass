// Studio for communities: reads + one command entry point. Same shape as studio curriculum:
// capability check (G15), then the owning community must be in the viewer's space and reached
// by the viewer (assistant/support only when ticked), then the write.
// On the hub, admins of the organization's spaces share the community (G48): everything but the groups
// a space owns, and not its published state. SQL: can_edit_community, can_edit_group_in.
import { isHubSpace } from '@/config/platform';
import { ALWAYS_REACH } from '@/lib/auth/capabilities';
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import type { CommandResult } from '@/lib/data/commandResult';
import { ConstraintError } from '@/lib/data/errors';
import type { AccessGroupPatch, ChannelPatch, CommunitySettingsPatch, Direction, ProductPatch, Repo } from '@/lib/data/repo';
import type { AccessGroup, Channel, ChannelKind, ChannelPrivacy, CommunitySettings, Product, Role } from '@/lib/data/types';
import { reachesAsStaff } from './access';
import { spaceNames } from '@/lib/data/names';
import { directory, type DirectoryEntry } from './feed';
import { authorOf } from './present';

export type StaffTick = {
  profileId: string;
  name: string;
  role: Role;
  ticked: boolean;
};
export type StudioCommunity = {
  community: Product;
  channels: Channel[];
  groups: AccessGroup[];
  settings: CommunitySettings;
  /** Everyone in the community (private channel member picker). */
  members: DirectoryEntry[];
  /** Picked members per private channel. */
  channelMembers: Record<string, string[]>;
  /** Picked moderators per channel (trusted members, G15). */
  channelModerators: Record<string, string[]>;
  /** Members whose posts wait for approval (G15 follow-up). */
  approvalMembers: string[];
  staff: StaffTick[];
  canManageStaff: boolean;
  /** community.moderate: picks channel moderators, works the reports queue. */
  canModerate: boolean;
  /** Takes the community on and off line. */
  canPublish: boolean;
};

const tickable = (role: Role): boolean => !ALWAYS_REACH.includes(role);

/** Admin of a space of the organization, on its hub (G48). */
const isShared = (viewer: Viewer): boolean => viewer.role === 'shared';

const reachesInStudio = async (repo: Repo, viewer: Viewer, communityId: string): Promise<boolean> =>
  isShared(viewer) || (await reachesAsStaff(repo, viewer, communityId));

/** Groups a space owns are run by that space alone. SQL: can_edit_group_in. */
export const editsGroup = (viewer: Viewer, group: AccessGroup): boolean => !isShared(viewer) || group.spaceId === null;

export async function studioCommunities(repo: Repo, viewer: Viewer): Promise<Product[] | null> {
  if (!viewerCan(viewer, 'community.edit')) return null;
  const communities = (await repo.products(viewer.space.id)).filter((p) => p.kind === 'community');
  const reached = await Promise.all(communities.map((c) => reachesInStudio(repo, viewer, c.id)));
  return communities.filter((_, i) => reached[i]);
}

/** The community if the viewer may edit it, else null. */
export async function editable(repo: Repo, viewer: Viewer, communityId: string): Promise<Product | null> {
  const community = await repo.product(communityId);
  if (!community || community.kind !== 'community' || community.spaceId !== viewer.space.id) return null;
  return (await reachesInStudio(repo, viewer, community.id)) ? community : null;
}

/** The community of an organization, null when not set up. */
export async function hubCommunity(repo: Repo, organizationId: string): Promise<Product | null> {
  return (await repo.products(organizationId)).find((p) => p.kind === 'community') ?? null;
}

/** The space's own group in the hub (G31), null until its first channel. Club groups are not it. */
async function spaceGroup(repo: Repo, hub: Product, spaceId: string): Promise<AccessGroup | null> {
  return (await repo.accessGroups(hub.id)).find((g) => g.spaceId === spaceId && g.clubId === null) ?? null;
}

/** Rows of these groups. */
export function inGroups<T extends { accessGroupId: string }>(rows: readonly T[], groups: readonly AccessGroup[]): T[] {
  const ids = new Set(groups.map((g) => g.id));
  return rows.filter((r) => ids.has(r.accessGroupId));
}

export type StudioSpaceChannels = { channels: Channel[] };

/** Studio of a space (not the hub): its private channels in the hub. Null without community.edit. */
export async function studioSpaceChannels(repo: Repo, viewer: Viewer): Promise<StudioSpaceChannels | null> {
  if (!viewerCan(viewer, 'community.edit') || isHubSpace(viewer.space)) return null;
  const hub = await hubCommunity(repo, viewer.space.organizationId);
  const group = hub && (await spaceGroup(repo, hub, viewer.space.id));
  if (!hub || !group) return { channels: [] };
  return { channels: (await repo.channels(hub.id)).filter((c) => c.accessGroupId === group.id) };
}

export async function studioCommunity(
  repo: Repo,
  viewer: Viewer,
  communityId: string,
): Promise<StudioCommunity | null> {
  if (!viewerCan(viewer, 'community.edit')) return null;
  const community = await editable(repo, viewer, communityId);
  if (!community) return null;
  const [allChannels, members, ticked, names, allGroups, settings, people] = await Promise.all([
    repo.channels(community.id),
    repo.members(viewer.space.id),
    repo.communityStaff(community.id),
    spaceNames(repo, viewer.space.id),
    repo.accessGroups(community.id),
    repo.communitySettings(community.id),
    directory(repo, community),
  ]);
  const groups = allGroups.filter((g) => editsGroup(viewer, g));
  const channels = inGroups(allChannels, groups);
  const privates = channels.filter((c) => c.privacy === 'private');
  const [picked, moderators, approvalMembers] = await Promise.all([
    Promise.all(privates.map((c) => repo.channelMembers(c.id))),
    Promise.all(channels.map((c) => repo.channelModerators(c.id))),
    repo.postApprovalMembers(community.id),
  ]);
  return {
    community,
    channels,
    groups,
    settings,
    members: people,
    channelMembers: Object.fromEntries(privates.map((c, i) => [c.id, picked[i] ?? []])),
    channelModerators: Object.fromEntries(channels.map((c, i) => [c.id, moderators[i] ?? []])),
    approvalMembers,
    staff: members
      .filter((m) => tickable(m.role))
      .map((m) => ({
        profileId: m.profileId,
        name: authorOf(names, m.profileId).name,
        role: m.role,
        ticked: ticked.includes(m.profileId),
      })),
    canManageStaff: viewerCan(viewer, 'staff.manage'),
    canModerate: viewerCan(viewer, 'community.moderate'),
    canPublish: !isShared(viewer),
  };
}

export type StudioCommunityCommand =
  | { op: 'createSpaceChannel'; title: string; kind: ChannelKind; readOnly: boolean }
  | { op: 'updateCommunity'; communityId: string; patch: ProductPatch }
  | {
      op: 'createChannel';
      communityId: string;
      title: string;
      kind: ChannelKind;
      privacy: ChannelPrivacy;
      readOnly: boolean;
      /** Default group when absent. */
      accessGroupId?: string;
    }
  | { op: 'updateChannel'; channelId: string; patch: ChannelPatch }
  | { op: 'deleteChannel'; channelId: string }
  | { op: 'moveChannel'; channelId: string; direction: Direction }
  | { op: 'setChannelMember'; channelId: string; profileId: string; on: boolean }
  | { op: 'setChannelModerator'; channelId: string; profileId: string; on: boolean }
  | { op: 'setPostApproval'; communityId: string; profileId: string; on: boolean }
  | { op: 'createGroup'; communityId: string; title: string }
  | { op: 'updateGroup'; groupId: string; patch: AccessGroupPatch }
  | { op: 'deleteGroup'; groupId: string }
  | { op: 'saveSettings'; communityId: string; patch: CommunitySettingsPatch }
  | { op: 'setStaff'; communityId: string; profileId: string; on: boolean };

const FORBIDDEN: CommandResult = { ok: false, error: 'forbidden' };
const NOT_FOUND: CommandResult = { ok: false, error: 'not_found' };

async function communityOfChannel(repo: Repo, channelId: string): Promise<string | null> {
  return (await repo.channel(channelId))?.communityId ?? null;
}

/** Channel ops a space's staff may run on its own hub channels (G31). */
const SPACE_CHANNEL_OPS = new Set<StudioCommunityCommand['op']>(['updateChannel', 'deleteChannel', 'moveChannel']);

/** The group is the viewer's space group or one of its club groups. SQL: can_edit_space_group. */
export async function isOwnSpaceGroup(repo: Repo, viewer: Viewer, groupId: string): Promise<boolean> {
  return (await repo.accessGroup(groupId))?.spaceId === viewer.space.id;
}

async function inOwnSpaceGroup(repo: Repo, viewer: Viewer, channelId: string): Promise<boolean> {
  const channel = await repo.channel(channelId);
  return channel !== null && isOwnSpaceGroup(repo, viewer, channel.accessGroupId);
}

/** Owning community id of each op; null = the viewer's own space group (createSpaceChannel). */
const targetOf = (repo: Repo, c: StudioCommunityCommand): Promise<string | null> | null => {
  switch (c.op) {
    case 'createSpaceChannel':
      return null;
    case 'updateCommunity':
    case 'createChannel':
    case 'createGroup':
    case 'saveSettings':
    case 'setStaff':
    case 'setPostApproval':
      return Promise.resolve(c.communityId);
    case 'updateChannel':
    case 'deleteChannel':
    case 'moveChannel':
    case 'setChannelMember':
    case 'setChannelModerator':
      return communityOfChannel(repo, c.channelId);
    case 'updateGroup':
    case 'deleteGroup':
      return repo.accessGroup(c.groupId).then((g) => g?.communityId ?? null);
  }
};

/** Group an op works in, null when it works on the community as a whole. */
async function groupOf(repo: Repo, c: StudioCommunityCommand): Promise<AccessGroup | null> {
  if ('groupId' in c) return repo.accessGroup(c.groupId);
  const id = 'channelId' in c ? (await repo.channel(c.channelId))?.accessGroupId : 'accessGroupId' in c ? c.accessGroupId : undefined;
  return id === undefined ? null : repo.accessGroup(id);
}

async function saveSettings(repo: Repo, communityId: string, patch: CommunitySettingsPatch): Promise<void> {
  const current = await repo.communitySettings(communityId);
  const pointValues = { ...current.pointValues, ...patch.pointValues };
  await repo.saveCommunitySettings({ ...current, ...patch, communityId, pointValues });
}

/** New channel in the viewer's space group; the first one makes the group. */
async function createSpaceChannel(repo: Repo, viewer: Viewer, c: Extract<StudioCommunityCommand, { op: 'createSpaceChannel' }>) {
  const hub = await hubCommunity(repo, viewer.space.organizationId);
  if (!hub || isHubSpace(viewer.space)) throw new ConstraintError('groups of the hub are made in the hub community');
  const group =
    (await spaceGroup(repo, hub, viewer.space.id)) ??
    (await repo.createAccessGroup({ communityId: hub.id, title: viewer.space.name, spaceId: viewer.space.id }));
  const { title, kind, readOnly } = c;
  return (await repo.createChannel({ communityId: hub.id, accessGroupId: group.id, title, kind, privacy: 'public', readOnly })).id;
}

async function defaultGroup(repo: Repo, communityId: string): Promise<string> {
  const group = (await repo.accessGroups(communityId)).find((g) => g.isDefault);
  if (!group) throw new ConstraintError('community has no default access level');
  return group.id;
}

async function setChannelMember(repo: Repo, c: Extract<StudioCommunityCommand, { op: 'setChannelMember' }>) {
  const channel = await repo.channel(c.channelId);
  const community = channel && (await repo.product(channel.communityId));
  if (!channel || !community) throw new ConstraintError('group not found');
  if (channel.privacy !== 'private') throw new ConstraintError('only private groups have picked members');
  if (c.on && !(await directory(repo, community)).some((m) => m.id === c.profileId)) {
    throw new ConstraintError('not a member of this community');
  }
  await repo.setChannelMember(c.channelId, c.profileId, c.on);
}

/** Picks (moderators, approval) are community members who are not staff. */
async function requireTrustedPick(repo: Repo, community: Product, profileId: string): Promise<void> {
  if (!(await directory(repo, community)).some((m) => m.id === profileId && !m.staff)) {
    throw new ConstraintError('pick a member of this community who is not staff');
  }
}

/** Staff already moderate every channel; picks are trusted members (G15). */
async function setChannelModerator(repo: Repo, c: Extract<StudioCommunityCommand, { op: 'setChannelModerator' }>) {
  const channel = await repo.channel(c.channelId);
  const community = channel && (await repo.product(channel.communityId));
  if (!channel || !community) throw new ConstraintError('group not found');
  if (c.on) await requireTrustedPick(repo, community, c.profileId);
  await repo.setChannelModerator(c.channelId, c.profileId, c.on);
}

/** Approval holds a member's posts for review; staff never wait. */
async function setPostApproval(repo: Repo, c: Extract<StudioCommunityCommand, { op: 'setPostApproval' }>) {
  const community = await repo.product(c.communityId);
  if (!community) throw new ConstraintError('community not found');
  if (c.on) await requireTrustedPick(repo, community, c.profileId);
  await repo.setPostApproval(c.communityId, c.profileId, c.on);
}

type Ctx = { repo: Repo; viewer: Viewer };

async function run({ repo, viewer }: Ctx, c: StudioCommunityCommand): Promise<string | undefined> {
  switch (c.op) {
    case 'createSpaceChannel':
      return createSpaceChannel(repo, viewer, c);
    case 'updateCommunity':
      return void (await repo.updateProduct(c.communityId, c.patch));
    case 'createChannel':
      return (
        await repo.createChannel({
          communityId: c.communityId,
          accessGroupId: c.accessGroupId ?? (await defaultGroup(repo, c.communityId)),
          title: c.title,
          kind: c.kind,
          privacy: c.privacy,
          readOnly: c.readOnly,
        })
      ).id;
    case 'updateChannel':
      return void (await repo.updateChannel(c.channelId, c.patch));
    case 'deleteChannel': {
      const channel = await repo.channel(c.channelId);
      if (channel && (await repo.channels(channel.communityId)).length <= 1) {
        throw new ConstraintError('a community needs at least one group');
      }
      // Rows cascade; DB triggers queue their files (storage_trash).
      return void (await repo.deleteChannel(c.channelId));
    }
    case 'moveChannel':
      return void (await repo.move('channels', c.channelId, c.direction));
    case 'setChannelMember':
      return void (await setChannelMember(repo, c));
    case 'setChannelModerator':
      return void (await setChannelModerator(repo, c));
    case 'setPostApproval':
      return void (await setPostApproval(repo, c));
    case 'createGroup':
      return (await repo.createAccessGroup({ communityId: c.communityId, title: c.title })).id;
    case 'updateGroup':
      return void (await repo.updateAccessGroup(c.groupId, c.patch));
    case 'deleteGroup':
      return void (await repo.deleteAccessGroup(c.groupId));
    case 'saveSettings':
      return void (await saveSettings(repo, c.communityId, c.patch));
    case 'setStaff': {
      const member = (await repo.members(viewer.space.id)).find((m) => m.profileId === c.profileId);
      if (!member || !tickable(member.role))
        throw new ConstraintError('only assistants and support are ticked per community');
      return void (await repo.setCommunityStaff(c.communityId, c.profileId, c.on));
    }
  }
}

export async function editCommunity(
  repo: Repo,
  viewer: Viewer,
  c: StudioCommunityCommand,
): Promise<CommandResult> {
  if (!viewer.profile || !viewerCan(viewer, 'community.edit')) return FORBIDDEN;
  if (c.op === 'updateCommunity' && c.patch.status !== undefined && isShared(viewer)) return FORBIDDEN;
  if (c.op === 'setStaff' && !viewerCan(viewer, 'staff.manage')) return FORBIDDEN;
  if ((c.op === 'setChannelModerator' || c.op === 'setPostApproval') && !viewerCan(viewer, 'community.moderate')) return FORBIDDEN;
  const own = 'channelId' in c && SPACE_CHANNEL_OPS.has(c.op) && (await inOwnSpaceGroup(repo, viewer, c.channelId));
  const pending = own ? null : targetOf(repo, c);
  if (pending) {
    const communityId = await pending;
    if (!communityId || !(await editable(repo, viewer, communityId))) return NOT_FOUND;
    const group = await groupOf(repo, c);
    if (group && !editsGroup(viewer, group)) return NOT_FOUND;
  }
  try {
    return { ok: true, id: await run({ repo, viewer }, c) };
  } catch (e) {
    if (e instanceof ConstraintError) return { ok: false, error: 'invalid', message: e.message };
    throw e;
  }
}
