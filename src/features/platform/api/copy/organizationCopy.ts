// The client's copy (G50): content, members, sales of ONE organization. Texts first, then files:
// when time or room runs out only files are missing, and the zip says which.
import { isHubSpace } from '@/config/platform';
import { toCsv } from '@/lib/csv/csv';
import type { Repo } from '@/lib/data/repo';
import type { Space } from '@/lib/data/types';
import { formatDate } from '@/lib/format/date';
import { ZIP_MAX_BYTES, ZIP_MAX_ENTRIES, type ZipEntry } from '@/lib/zip/zipStream';
import { communityEntries } from './community';
import { createShelf, type CopyFile } from './shelf';
import { spaceEntries } from './space';

export type OpenedFile = { /** Bytes; null = the store did not say. */ size: number | null; body: AsyncIterable<Uint8Array> };
export type CopyDeps = {
  /** The service repo: the copy also holds private groups. */
  repo: Repo;
  /** Throws when the file cannot be read. */
  open(file: CopyFile): Promise<OpenedFile>;
  now: () => Date;
  /** No new file after this. */
  until: Date;
};

const readme = (hub: Space, now: Date): string => `${hub.name}
Copy made on ${formatDate(now)}.

INSIDE
members.csv: everyone who joined, with email.
spaces/: one folder for each space, and one for the front page. Programs, library, site words, products, offers, sales, subscriptions, contacts, who has access to what, coaching sessions.
community/: one page for each group, private groups too. Posts, replies, photos, chat.
missing-files.txt: only there when a file could not be added.

Pages (.html) open in any browser. Tables (.csv) open in Excel, Numbers or Google Sheets. Times are UTC.

NOT INSIDE
Private messages between members.
Coaches' private notes, and what a client wrote for a session.
Members' progress, quiz answers, certificates, and comments on lessons.
Videos: they stay in your Vimeo account. The pages link to them.
Passwords, and the PayPal and email connections.

These files hold personal data of your members. Keep them safe.
`;

async function* texts({ repo, now }: CopyDeps, hub: Space, shelf: ReturnType<typeof createShelf>): AsyncGenerator<ZipEntry> {
  const [people, spaces] = await Promise.all([repo.organizationPeople(hub.id), repo.organizationSpaces(hub.id)]);
  const emails = new Map(people.map((p) => [p.profileId, p.email]));
  const names = new Map(people.map((p) => [p.profileId, p.displayName]));
  yield { path: 'README.txt', body: readme(hub, now()) };
  yield { path: 'members.csv', body: toCsv(['name', 'email', 'about'], people.map((p) => [p.displayName, p.email, p.bio ?? ''])) };

  const communityIds: string[] = [];
  for (const space of [hub, ...spaces]) {
    communityIds.push(...(await repo.products(space.id)).filter((p) => p.kind === 'community').map((p) => p.id));
    yield* spaceEntries({ repo, space, shelf, emails });
  }
  yield* communityEntries({ repo, communityIds, names, shelf });
}

async function* files({ open, now, until }: CopyDeps, all: readonly CopyFile[], entriesBefore: number): AsyncGenerator<ZipEntry> {
  const missing: string[] = [];
  let bytes = 0;
  let entries = entriesBefore;
  for (const file of all) {
    const skip = (why: string) => missing.push(`${file.to}: ${why}`);
    if (now() >= until) skip('no time left');
    else if (entries >= ZIP_MAX_ENTRIES || bytes >= ZIP_MAX_BYTES) skip('the copy is full');
    else {
      const opened = await open(file).catch((error: unknown) => {
        console.error('file not in the copy', { path: file.path, error });
        return null;
      });
      if (!opened) skip('could not be read');
      else if (bytes + (opened.size ?? 0) > ZIP_MAX_BYTES) skip('the copy is full');
      else {
        entries += 1;
        yield { path: file.to, body: counted(opened.body, (n) => (bytes += n), () => skip('cut off, not complete')) };
      }
    }
  }
  if (missing.length > 0) yield { path: 'missing-files.txt', body: `These files are not in the copy:\n\n${missing.join('\n')}\n` };
}

/** The entry is already open in the zip: a broken read ends the file early instead of breaking the whole copy. */
async function* counted(body: AsyncIterable<Uint8Array>, add: (bytes: number) => void, broken: () => void): AsyncGenerator<Uint8Array> {
  try {
    for await (const chunk of body) {
      add(chunk.length);
      yield chunk;
    }
  } catch (error) {
    console.error('file cut off in the copy', error);
    broken();
  }
}

/** Null: no such organization. */
export async function organizationCopy(deps: CopyDeps, slug: string): Promise<AsyncGenerator<ZipEntry> | null> {
  const hub = await deps.repo.spaceBySlug(slug);
  if (!hub || !isHubSpace(hub)) return null;
  return (async function* () {
    const shelf = createShelf();
    let written = 0;
    for await (const entry of texts(deps, hub, shelf)) {
      written += 1;
      yield entry;
    }
    yield* files(deps, shelf.files, written);
  })();
}
