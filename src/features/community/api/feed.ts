// Member-facing community reads: channel feed, post page, directory, the viewer's communities.
import type { Viewer } from '@/lib/auth/viewer';
import { spaceNames } from '@/lib/data/names';
import type { Repo } from '@/lib/data/repo';
import type { Channel, Post, PostStatus, Product } from '@/lib/data/types';
import type { MentionOption } from '@/lib/mentions/markup';
import { postPhotoHref } from '../paths';
import { channelAccess, communityAccess, readableChannels, type ChannelAccess, type CommunityAccess } from './access';
import { channelSections, type ChannelSection } from './channelSections';
import {
  authorOf,
  buildThread,
  CHAT_LIMIT,
  messageItems,
  reactionCounts,
  visibleComments,
  type Author,
  type CommentNode,
  type MessageItem,
  type ReactionCount,
} from './present';
import { inFeed, postOpen, seesPost } from './visibility';

export type PostItem = {
  id: string;
  channelId: string;
  body: string;
  author: Author;
  createdAt: Date;
  pinned: boolean;
  hidden: boolean;
  /** Takes no new comments. */
  locked: boolean;
  /** Pending / rejected: only the author (feed) and moderators (review tabs) see it. */
  status: PostStatus;
  reactions: ReactionCount[];
  commentCount: number;
  canDelete: boolean;
  /** Written by the viewer (others may report it). */
  mine: boolean;
  /** In order; `href` is the signed route, `thumbHref` its small copy for the grid. */
  photos: { id: string; href: string; thumbHref: string }[];
  /** Visitors (G40): how many photos members see here. */
  memberPhotos?: number;
};

export type DirectoryEntry = { id: string; name: string; staff: boolean };

export type CommunityPage =
  | { kind: 'locked'; community: Product }
  | {
      kind: 'open';
      community: Product;
      access: CommunityAccess;
      /** Side nav: channels the viewer reads, by access group (G31). */
      sections: ChannelSection[];
      channel: Channel;
      /** The viewer's rules in this channel (post = post in a feed, send in a chat). */
      rules: ChannelAccess;
      /** Feed channels only. */
      posts: PostItem[];
      /** Chat channels only: the latest CHAT_LIMIT lines, oldest first. */
      messages: MessageItem[];
      members: MentionOption[];
    };

export type PostPage = {
  community: Product;
  access: CommunityAccess;
  /** Side nav: channels the viewer reads, by access group (G31). */
  sections: ChannelSection[];
  channel: Channel;
  rules: ChannelAccess;
  post: PostItem;
  /** Takes new comments (postOpen). */
  open: boolean;
  comments: CommentNode[];
  members: MentionOption[];
};

/** A community product of the viewer's space; drafts only exist for those who reach them. */
export async function loadCommunity(repo: Repo, viewer: Viewer, slug: string, now: Date) {
  const community = await repo.productBySlug(viewer.space.id, slug);
  if (!community || community.kind !== 'community') return null;
  const access = await communityAccess(repo, viewer, community, now);
  if (community.status !== 'published' && !access.read) return null;
  return { community, access };
}

/** The space's one community (G29), whoever looks. */
export const spaceCommunity = async (repo: Repo, spaceId: string): Promise<Product | null> =>
  (await repo.products(spaceId)).find((p) => p.kind === 'community') ?? null;

/** Slug of the space's one community (G29) for `/community`; null when none or hidden from the viewer. */
export async function spaceCommunitySlug(repo: Repo, viewer: Viewer, now: Date): Promise<string | null> {
  const community = await spaceCommunity(repo, viewer.space.id);
  return community && (await loadCommunity(repo, viewer, community.slug, now)) ? community.slug : null;
}

/** Card data of posts the caller already checked the viewer may see. */
export async function postItems(
  repo: Repo,
  viewer: Viewer,
  community: Product,
  posts: readonly Post[],
  rules: ChannelAccess,
): Promise<PostItem[]> {
  const ids = posts.map((p) => p.id);
  const [who, reactions, comments, photos] = await Promise.all([
    spaceNames(repo, viewer.space.id),
    repo.reactions('post', ids),
    repo.comments('post', ids),
    repo.postPhotos(ids),
  ]);
  const me = viewer.profile?.id ?? null;
  return posts.map((p) => ({
    id: p.id,
    channelId: p.channelId,
    body: p.body,
    author: authorOf(who, p.authorId),
    createdAt: p.createdAt,
    pinned: p.pinned,
    hidden: p.hiddenAt !== null,
    locked: p.lockedAt !== null,
    status: p.status,
    reactions: reactionCounts(reactions, p.id, me),
    commentCount: visibleComments(comments.filter((c) => c.targetId === p.id), rules.moderateComments).length,
    canDelete: rules.moderatePosts || p.authorId === me,
    mine: p.authorId === me,
    photos: photos
      .filter((ph) => ph.postId === p.id)
      .map((ph) => ({
        id: ph.id,
        href: postPhotoHref(community.slug, p.id, ph.id),
        thumbHref: postPhotoHref(community.slug, p.id, ph.id, 'thumb'),
      })),
  }));
}

const mentionOptions = (entries: readonly DirectoryEntry[]): MentionOption[] => entries.map(({ id, name }) => ({ id, name }));

const readableSections = async (repo: Repo, access: CommunityAccess, communityId: string, me: string): Promise<ChannelSection[]> =>
  channelSections(repo, communityId, await readableChannels(repo, access, await repo.channels(communityId), me));

export async function communityPage(
  repo: Repo,
  viewer: Viewer,
  slug: string,
  channelId: string | null,
  now: Date,
): Promise<CommunityPage | null> {
  const found = await loadCommunity(repo, viewer, slug, now);
  if (!found) return null;
  const { community, access } = found;
  if (!access.read) return { kind: 'locked', community };
  const me = viewer.profile!.id;
  const sections = await readableSections(repo, access, community.id, me);
  const channels = sections.flatMap((s) => s.channels);
  const channel = channelId === null ? channels[0] : channels.find((c) => c.id === channelId);
  if (!channel) return null;
  const isChat = channel.kind === 'chat';
  const rules = await channelAccess(repo, access, channel, me);
  const [posts, messages, members] = await Promise.all([
    isChat ? [] : repo.posts(channel.id).then((rows) => postItems(repo, viewer, community, rows.filter((p) => inFeed(p, me)), rules)),
    isChat ? chatLines(repo, viewer, community, { channelId: channel.id }, rules.moderatePosts) : [],
    directory(repo, community),
  ]);
  return {
    kind: 'open',
    community,
    access,
    sections,
    channel,
    rules,
    posts,
    messages,
    members: mentionOptions(members),
  };
}

/** Latest lines of a chat channel or DM thread, shaped for the viewer. */
export async function chatLines(
  repo: Repo,
  viewer: Viewer,
  community: Product,
  where: { channelId: string } | { threadId: string },
  moderate: boolean,
): Promise<MessageItem[]> {
  const [rows, names] = await Promise.all([repo.messages(where, CHAT_LIMIT), spaceNames(repo, viewer.space.id)]);
  return messageItems(rows, names, viewer.profile?.id ?? null, moderate, community.slug);
}

export async function postPage(repo: Repo, viewer: Viewer, slug: string, postId: string, now: Date): Promise<PostPage | null> {
  const found = await loadCommunity(repo, viewer, slug, now);
  if (!found?.access.read) return null;
  const { community, access } = found;
  const row = await repo.post(postId);
  const channel = row ? await repo.channel(row.channelId) : null;
  if (!row || !channel || channel.communityId !== community.id) return null;
  const me = viewer.profile!.id;
  const rules = await channelAccess(repo, access, channel, me);
  if (!rules.read || !seesPost(rules.moderatePosts, row, me)) return null;
  const commentsWithReactions = repo
    .comments('post', [row.id])
    .then(async (cs) => ({ cs, reactions: await repo.reactions('comment', cs.map((c) => c.id)) }));
  const [[post], { cs: comments, reactions }, who, members, sections] = await Promise.all([
    postItems(repo, viewer, community, [row], rules),
    commentsWithReactions,
    spaceNames(repo, viewer.space.id),
    directory(repo, community),
    readableSections(repo, access, community.id, me),
  ]);
  return {
    community,
    access,
    sections,
    channel,
    rules,
    post: post!,
    open: postOpen(row),
    comments: buildThread(comments, reactions, who, viewer.profile?.id ?? null, rules.moderateComments),
    members: mentionOptions(members),
  };
}

/** Active grant holders plus staff who reach the community (G15), by name. */
export async function directory(repo: Repo, community: Product): Promise<DirectoryEntry[]> {
  const [roster, who] = await Promise.all([repo.communityRoster(community.id), spaceNames(repo, community.spaceId)]);
  return roster
    .map((r) => ({ ...authorOf(who, r.profileId), staff: r.role !== null }))
    .toSorted((a, b) => a.name.localeCompare(b.name));
}

/** Communities of the space the viewer can read (space page tiles). */
export async function myCommunities(repo: Repo, viewer: Viewer, now: Date): Promise<Product[]> {
  if (!viewer.profile) return [];
  const communities = (await repo.products(viewer.space.id)).filter((p) => p.kind === 'community');
  const access = await Promise.all(communities.map((c) => communityAccess(repo, viewer, c, now)));
  return communities.filter((_, i) => access[i]?.read);
}
