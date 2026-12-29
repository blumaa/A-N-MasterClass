// The viewer's notification feed, unread badge, mark-all-read, and step (lesson) comment threads.
import type { Viewer } from '@/lib/auth/viewer';
import { viewerCan } from '@/lib/auth/viewer';
import type { Repo } from '@/lib/data/repo';
import type { Notification, NotificationType } from '@/lib/data/types';
import type { StepGate } from './commands';
import { spaceNames } from '@/lib/data/names';
import { authorOf, buildThread, type CommentNode } from './present';

/** Where a notification leads. The app turns this into a URL (programs paths live in another feature). */
export type NotificationLink =
  | { kind: 'post'; community: string; postId: string }
  | { kind: 'step'; program: string; stepId: string }
  | { kind: 'reports'; community: string };

export type NotificationItem = {
  id: string;
  text: string;
  link: NotificationLink | null;
  createdAt: Date;
  unread: boolean;
};

export const FEED_LIMIT = 50;

const PHRASES: Record<NotificationType, (target: string) => string> = {
  comment: () => 'replied to your post',
  reply: () => 'replied to you',
  mention: () => 'mentioned you',
  reaction: () => 'reacted to your contribution',
  step_comment: (target) => `commented on ${target}`,
  report: (target) => `reported content in ${target}`,
};

type Target = { link: NotificationLink; title: string };

async function postTarget(repo: Repo, postId: string): Promise<Target | null> {
  const post = await repo.post(postId);
  const channel = post ? await repo.channel(post.channelId) : null;
  const community = channel ? await repo.product(channel.communityId) : null;
  return community ? { link: { kind: 'post', community: community.slug, postId }, title: community.title } : null;
}

async function stepTarget(repo: Repo, stepId: string, recipientId: string, now: Date): Promise<Target | null> {
  const [step, programIds] = await Promise.all([repo.step(stepId), repo.programsWithStep(stepId)]);
  // A shared step has one thread; open it in a program the recipient is in.
  const grants = await Promise.all(programIds.map((id) => repo.activeGrant(id, recipientId, now)));
  const programId = programIds.find((_, i) => grants[i]) ?? programIds[0];
  const program = programId ? await repo.product(programId) : null;
  return step && program ? { link: { kind: 'step', program: program.slug, stepId }, title: step.title } : null;
}

async function reportsTarget(repo: Repo, communityId: string): Promise<Target | null> {
  const community = await repo.product(communityId);
  return community ? { link: { kind: 'reports', community: community.slug }, title: community.title } : null;
}

type Describable = Pick<Notification, 'recipientId' | 'actorId' | 'type' | 'postId' | 'stepId' | 'communityId'>;

const targetOf = (repo: Repo, n: Describable, now: Date): Promise<Target | null> => {
  if (n.postId) return postTarget(repo, n.postId);
  if (n.stepId) return stepTarget(repo, n.stepId, n.recipientId, now);
  return n.communityId ? reportsTarget(repo, n.communityId) : Promise.resolve(null);
};

export type NotificationText = { recipientId: string; text: string; link: NotificationLink | null };

/** Text and link of each notification. SSOT for the feed and web push. */
export async function describeNotifications(repo: Repo, spaceId: string, rows: readonly Describable[], now: Date): Promise<NotificationText[]> {
  const [names, targets] = await Promise.all([spaceNames(repo, spaceId), Promise.all(rows.map((n) => targetOf(repo, n, now)))]);
  return rows.map((n, i) => {
    const target = targets[i] ?? null;
    return {
      recipientId: n.recipientId,
      text: `${authorOf(names, n.actorId).name} ${PHRASES[n.type](target?.title ?? 'a lesson')}`,
      link: target?.link ?? null,
    };
  });
}

export async function notificationFeed(repo: Repo, viewer: Viewer, now: Date, limit = FEED_LIMIT): Promise<NotificationItem[]> {
  if (!viewer.profile) return [];
  const rows = await repo.notifications(viewer.space.id, viewer.profile.id, Math.min(limit, FEED_LIMIT));
  const texts = await describeNotifications(repo, viewer.space.id, rows, now);
  return rows.map((n, i) => ({
    id: n.id,
    text: texts[i]!.text,
    link: texts[i]!.link,
    createdAt: n.createdAt,
    unread: n.readAt === null,
  }));
}

export async function unreadCount(repo: Repo, viewer: Viewer): Promise<number> {
  return viewer.profile ? repo.unreadNotificationCount(viewer.space.id, viewer.profile.id) : 0;
}

export async function markAllRead(repo: Repo, viewer: Viewer, now: Date): Promise<void> {
  if (viewer.profile) await repo.markNotificationsRead(viewer.space.id, viewer.profile.id, now);
}

/** The same over every site on one address (G55). */
type Viewers = readonly (Viewer | undefined)[];
const present = (viewers: Viewers): Viewer[] => viewers.filter((v) => v !== undefined);

export async function siteFeed(repo: Repo, viewers: Viewers, now: Date, limit = FEED_LIMIT): Promise<NotificationItem[]> {
  const feeds = await Promise.all(present(viewers).map((v) => notificationFeed(repo, v, now, limit)));
  return feeds.flat().sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, limit);
}

export async function siteUnread(repo: Repo, viewers: Viewers): Promise<number> {
  return (await Promise.all(present(viewers).map((v) => unreadCount(repo, v)))).reduce((sum, n) => sum + n, 0);
}

export async function markSiteRead(repo: Repo, viewers: Viewers, now: Date): Promise<void> {
  await Promise.all(present(viewers).map((v) => markAllRead(repo, v, now)));
}

export type StepThread = { comments: CommentNode[]; canComment: boolean; moderate: boolean };

/** Lesson comments (polymorphic target 'step'). Null when the step is not open to the viewer. */
export async function stepThread(repo: Repo, viewer: Viewer, stepId: string, gate: StepGate): Promise<StepThread | null> {
  if (!(await gate(stepId))) return null;
  const moderate = viewerCan(viewer, 'comments.moderate');
  const [rows, names] = await Promise.all([repo.comments('step', [stepId]), spaceNames(repo, viewer.space.id)]);
  const mine = rows.filter((c) => c.spaceId === viewer.space.id);
  const reactions = await repo.reactions('comment', mine.map((c) => c.id));
  return {
    comments: buildThread(mine, reactions, names, viewer.profile?.id ?? null, moderate),
    canComment: viewer.profile !== null,
    moderate,
  };
}
