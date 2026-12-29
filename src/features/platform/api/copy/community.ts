// The client's copy: the community, one page per group. Reads groups only, never private messages.
import { toCsv } from '@/lib/csv/csv';
import type { Repo } from '@/lib/data/repo';
import type { Channel, Comment, Post } from '@/lib/data/types';
import { formatDateTime } from '@/lib/format/date';
import { getPlainText } from '@/lib/mentions/markup';
import { textHtml } from '@/lib/text/html';
import { slugify } from '@/lib/text/slugify';
import type { ZipEntry } from '@/lib/zip/zipStream';
import { htmlPage, linkHtml, quiet, tag } from './page';
import { uniqueNames, type Shelf } from './shelf';

const FOLDER = 'community';
type Names = ReadonlyMap<string, string>;

const said = (names: Names, by: string, at: Date, marks: readonly (string | false)[], body: string): string =>
  tag('strong', names.get(by) ?? 'Former member') +
  quiet([formatDateTime(at), ...marks].filter(Boolean).join(' · ')) +
  `<p>${textHtml(getPlainText(body))}</p>`;

async function feedHtml(repo: Repo, channel: Channel, names: Names, shelf: Shelf): Promise<string> {
  const posts = await repo.posts(channel.id);
  const ids = posts.map((p) => p.id);
  const [comments, photos] = await Promise.all([repo.comments('post', ids), repo.postPhotos(ids)]);
  const commentsOf = Map.groupBy(comments, (c) => c.targetId);
  const photosOf = Map.groupBy(photos, (p) => p.postId);

  const commentHtml = (c: Comment, all: readonly Comment[]): string =>
    `<div class="reply">${said(names, c.authorId, c.createdAt, [c.hiddenAt !== null && 'hidden'], c.body)}${all
      .filter((r) => r.parentId === c.id)
      .map((r) => commentHtml(r, all))
      .join('')}</div>`;
  const postHtml = (post: Post): string => {
    const replies = commentsOf.get(post.id) ?? [];
    const pictures = (photosOf.get(post.id) ?? []).map((p, i) => linkHtml(shelf.put(FOLDER, 'community', p.path, `${channel.title} photo`), `Photo ${i + 1}`));
    const marks = [post.status !== 'published' && post.status, post.hiddenAt !== null && 'hidden', post.pinned && 'pinned'];
    return `<article>${said(names, post.authorId, post.createdAt, marks, post.body)}${pictures.length > 0 ? `<p>${pictures.join(' ')}</p>` : ''}${replies
      .filter((c) => c.parentId === null)
      .map((c) => commentHtml(c, replies))
      .join('')}</article>`;
  };
  return posts.map(postHtml).join('');
}

async function chatHtml(repo: Repo, channel: Channel, names: Names, shelf: Shelf): Promise<string> {
  const messages = await repo.messages({ channelId: channel.id }, Infinity);
  return messages
    .map(({ authorId, createdAt, body, attachment }) => {
      const file = attachment ? `<p>${linkHtml(shelf.put(FOLDER, 'community', attachment.path, attachment.name), attachment.name)}</p>` : '';
      return `<article>${said(names, authorId, createdAt, [], body)}${file}</article>`;
    })
    .join('');
}

export type CommunityCopy = { repo: Repo; communityIds: readonly string[]; names: Names; shelf: Shelf };

export async function* communityEntries({ repo, communityIds, names, shelf }: CommunityCopy): AsyncGenerator<ZipEntry> {
  const unique = uniqueNames();
  for (const id of communityIds) {
    for (const channel of await repo.channels(id)) {
      const body = await (channel.kind === 'chat' ? chatHtml : feedHtml)(repo, channel, names, shelf);
      const about = quiet(channel.privacy === 'private' ? 'Private group' : 'Group');
      yield { path: `${FOLDER}/${unique(`${slugify(channel.title) || 'group'}.html`)}`, body: htmlPage(channel.title, about + (body || quiet('Nothing here.'))) };
    }
  }
  const meetups = (await Promise.all(communityIds.map((id) => repo.meetups(id)))).flat();
  if (meetups.length > 0) {
    const rows = meetups.map((m) => [m.startsAt.toISOString(), m.endsAt.toISOString(), m.timeZone, m.title, m.description, m.location, m.repeat?.freq ?? '']);
    yield { path: `${FOLDER}/meetings.csv`, body: toCsv(['starts', 'ends', 'time_zone', 'title', 'description', 'link', 'repeats'], rows) };
  }
  const challenges = (await Promise.all(communityIds.map((id) => repo.challenges(id)))).flat();
  if (challenges.length > 0) {
    const rows = challenges.map((c) => [c.startsAt.toISOString(), c.endsAt.toISOString(), c.title, c.description, c.prize ?? '']);
    yield { path: `${FOLDER}/challenges.csv`, body: toCsv(['starts', 'ends', 'title', 'description', 'prize'], rows) };
  }
}
