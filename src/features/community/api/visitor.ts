// What a signed-out visitor reads of the Discover community (G40): published posts in public feed
// groups everyone gets. First names only; no photos, no ids of people, no directory, nothing to do.
// The database gives visitors no rights: callers pass the service repo, so THIS file is the boundary.
import { isHubSpace } from '@/config/platform';
import type { Viewer } from '@/lib/auth/viewer';
import { firstName, spaceNames } from '@/lib/data/names';
import type { Repo } from '@/lib/data/repo';
import type { Channel, Product } from '@/lib/data/types';
import { plainMentions } from '@/lib/mentions/markup';
import { NONE, type ChannelAccess, type CommunityAccess } from './access';
import type { ChannelSection } from './channelSections';
import { postItems, spaceCommunity, type CommunityPage, type PostItem, type PostPage } from './feed';
import { buildThread, type Author, type CommentItem } from './present';
import { inFeed, postOpen } from './visibility';

const ACCESS: CommunityAccess = { ...NONE, read: true };
const RULES: ChannelAccess = { read: true, post: false, moderatePosts: false, moderateComments: false };

/** Signed out in Discover. Every other space keeps its community for members. */
export const readsAsVisitor = (viewer: Viewer): boolean => viewer.profile === null && isHubSpace(viewer.space);

const publicText = <T extends { author: Author; body: string }>(item: T): T => ({
  ...item,
  author: { id: '', name: firstName(item.author.name) },
  body: plainMentions(item.body, firstName),
});

const publicPost = (post: PostItem): PostItem => ({ ...publicText(post), photos: [], memberPhotos: post.photos.length });

type Open = { community: Product; channels: Channel[]; sections: ChannelSection[] };

async function openToVisitors(service: Repo, viewer: Viewer, slug: string): Promise<Open | null> {
  if (!readsAsVisitor(viewer)) return null;
  const community = await spaceCommunity(service, viewer.space.id);
  if (!community || community.slug !== slug || community.status !== 'published') return null;
  const [groups, all] = await Promise.all([service.accessGroups(community.id), service.channels(community.id)]);
  const everyone = groups.find((g) => g.isDefault);
  if (!everyone) return null;
  const channels = all.filter((c) => c.accessGroupId === everyone.id && c.privacy === 'public' && c.kind === 'feed');
  return { community, channels, sections: [{ id: everyone.id, label: null, channels }] };
}

export async function visitorCommunityPage(
  service: Repo,
  viewer: Viewer,
  slug: string,
  channelId: string | null,
): Promise<CommunityPage | null> {
  const found = await openToVisitors(service, viewer, slug);
  if (!found) return null;
  const { community, channels, sections } = found;
  const channel = channelId === null ? channels[0] : channels.find((c) => c.id === channelId);
  if (!channel) return null;
  const rows = (await service.posts(channel.id)).filter((p) => inFeed(p, null));
  const posts = (await postItems(service, viewer, community, rows, RULES)).map(publicPost);
  return { kind: 'open', community, access: ACCESS, sections, channel, rules: RULES, posts, messages: [], members: [] };
}

export async function visitorPostPage(service: Repo, viewer: Viewer, slug: string, postId: string): Promise<PostPage | null> {
  const found = await openToVisitors(service, viewer, slug);
  const row = found ? await service.post(postId) : null;
  const channel = found?.channels.find((c) => c.id === row?.channelId);
  if (!found || !row || !channel || !inFeed(row, null)) return null;
  const { community, sections } = found;
  const [[post], comments, names] = await Promise.all([
    postItems(service, viewer, community, [row], RULES),
    service.comments('post', [row.id]),
    spaceNames(service, viewer.space.id),
  ]);
  const reactions = await service.reactions('comment', comments.map((c) => c.id));
  const thread = buildThread(comments, reactions, names, null, false).map((top) => ({
    ...publicText(top),
    replies: top.replies.map((r) => publicText<CommentItem>(r)),
  }));
  return {
    community,
    access: ACCESS,
    sections,
    channel,
    rules: RULES,
    post: publicPost(post!),
    open: postOpen(row),
    comments: thread,
    members: [],
  };
}
