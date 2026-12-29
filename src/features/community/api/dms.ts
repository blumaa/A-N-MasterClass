// Direct message reads: inbox with unread marks, one thread, and who the viewer may message.
// One inbox per organization (G30, G45): every site of it shows the person's threads there, none of another organization's.
import type { Viewer } from '@/lib/auth/viewer';
import type { Repo } from '@/lib/data/repo';
import type { DmRead, DmThread, Message, Product } from '@/lib/data/types';
import { canReply, canStart, dmContext, otherOf, threadScope, type DmContext } from './chat';
import { spaceNames } from '@/lib/data/names';
import { chatLines } from './feed';
import { authorOf, type Author, type MessageItem } from './present';

export type InboxItem = {
  id: string;
  /** Name of the site the thread belongs to. */
  site: string;
  other: Author;
  last: { body: string; createdAt: Date; mine: boolean } | null;
  unread: boolean;
};

export type DmThreadPage = {
  threadId: string;
  /** Space the thread belongs to (its people's photos). */
  spaceId: string;
  communityId: string;
  site: string;
  other: Author;
  messages: MessageItem[];
  canSend: boolean;
  /** The viewer blocked the other person. */
  blocking: boolean;
};

/** Unread = the latest message is from the other side and came after the viewer last opened the thread. */
export const isUnread = (last: Message | null, me: string, read: DmRead | undefined): boolean =>
  last !== null && last.authorId !== me && (!read || last.createdAt > read.readAt);

const lastMessage = async (repo: Repo, thread: DmThread): Promise<Message | null> =>
  (await repo.messages({ threadId: thread.id }, 1))[0] ?? null;

/** DM context of each community the threads belong to; null where the person may not read it. */
async function contexts(repo: Repo, viewer: Viewer, threads: readonly DmThread[], now: Date): Promise<Map<string, DmContext | null>> {
  const ids = [...new Set(threads.map((t) => t.communityId))];
  const found = await Promise.all(
    ids.map(async (id) => {
      const community = await repo.product(id);
      return community ? dmContext(repo, viewer, community, now) : null;
    }),
  );
  return new Map(ids.map((id, i) => [id, found[i] ?? null]));
}

/** Every thread of the person, across all sites (G30: one login, one inbox), newest first.
 * Threads of communities the person can no longer read are left out. */
export async function dmInbox(repo: Repo, viewer: Viewer, now: Date): Promise<InboxItem[]> {
  const me = viewer.profile?.id;
  if (!me) return [];
  const all = await repo.dmThreads(me);
  const dms = await contexts(repo, viewer, all, now);
  const threads = all.filter((t) => dms.get(t.communityId));
  const spaceIds = [...new Set([...dms.values()].flatMap((dm) => (dm ? [dm.viewer.space.id] : [])))];
  const [lasts, reads, names] = await Promise.all([
    Promise.all(threads.map((t) => lastMessage(repo, t))),
    repo.dmReads(
      me,
      threads.map((t) => t.id),
    ),
    Promise.all(spaceIds.map((id) => spaceNames(repo, id))),
  ]);
  const namesOf = new Map(spaceIds.map((id, i) => [id, names[i]!]));
  return threads
    .map((t, i) => {
      const space = dms.get(t.communityId)!.viewer.space;
      const last = lasts[i] ?? null;
      return {
        id: t.id,
        site: space.name,
        other: authorOf(namesOf.get(space.id)!, otherOf(t, me)),
        last: last && { body: last.body, createdAt: last.createdAt, mine: last.authorId === me },
        unread: isUnread(
          last,
          me,
          reads.find((r) => r.threadId === t.id),
        ),
      };
    })
    .toSorted((a, b) => (b.last?.createdAt.getTime() ?? 0) - (a.last?.createdAt.getTime() ?? 0));
}

/** Count of threads with unread messages (top bar envelope). */
export async function unreadDms(repo: Repo, viewer: Viewer, now: Date): Promise<number> {
  return (await dmInbox(repo, viewer, now)).filter((t) => t.unread).length;
}

/** One thread of the viewer, from any site; marks it read. Null when missing or not theirs. */
export async function dmThreadPage(repo: Repo, viewer: Viewer, threadId: string, now: Date): Promise<DmThreadPage | null> {
  const found = await threadScope(repo, viewer, threadId, now);
  const me = viewer.profile?.id;
  if (!found || !me) return null;
  const { thread, dm } = found;
  const other = otherOf(thread, me);
  const [messages, names] = await Promise.all([
    chatLines(repo, dm.viewer, dm.community, { threadId }, false),
    spaceNames(repo, dm.viewer.space.id),
    repo.markDmRead(threadId, me, now),
  ]);
  return {
    threadId,
    spaceId: dm.viewer.space.id,
    communityId: dm.community.id,
    site: dm.viewer.space.name,
    other: authorOf(names, other),
    messages,
    canSend: canReply(dm, me, other),
    blocking: dm.blocks.some((b) => b.blockerId === me && b.blockedId === other),
  };
}

/** Profile ids the viewer may start a DM with (members page buttons). */
export async function dmTargets(repo: Repo, viewer: Viewer, community: Product, now: Date): Promise<Set<string>> {
  const dm = await dmContext(repo, viewer, community, now);
  const me = viewer.profile?.id;
  if (!dm || !me) return new Set();
  return new Set([...dm.memberIds].filter((id) => canStart(dm, me, id)));
}
