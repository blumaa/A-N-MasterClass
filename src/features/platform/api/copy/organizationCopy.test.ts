import { expect, it, vi } from 'vitest';
import { createFakeRepo } from '@/lib/data/fake/fakeRepo';
import { seedDb, SEED_IDS } from '@/lib/data/fake/seed';
import { FIDDLE_IDS, seedFiddle } from '@/lib/data/fake/seedFiddle';
import { seedSample } from '@/lib/data/fake/seedSample';
import { seedSite } from '@/lib/data/fake/seedSite';
import { unzip } from '@/lib/zip/testing/unzip';
import { zipChunks } from '@/lib/zip/zipStream';
import { organizationCopy, type CopyDeps } from './organizationCopy';

const NOW = new Date('2026-12-27T10:00:00Z');
const LATER = new Date('2026-12-27T10:04:00Z');

async function* bytes(text: string) {
  yield new TextEncoder().encode(text);
}

function setup(over: Partial<CopyDeps> = {}) {
  const db = seedSample(seedFiddle(seedSite(seedDb())));
  const deps: CopyDeps = { repo: createFakeRepo(db), open: async ({ path }) => ({ size: path.length, body: bytes(path) }), now: () => NOW, until: LATER, ...over };
  const copy = async (slug = 'discover') => {
    const entries = await organizationCopy(deps, slug);
    return entries && unzip(zipChunks(entries));
  };
  return { db, copy };
}

/** A picture in the hub's General group. */
function addPhoto(db: ReturnType<typeof setup>['db'], path = 'hub/photo.jpg') {
  const post = db.posts.find((p) => p.channelId === SEED_IDS.hubGeneral);
  if (!post) throw new Error('sample has no hub post');
  db.postPhotos.push({ id: 'photo-1', postId: post.id, path, thumbPath: `${path}-small`, position: 0 });
}

it('holds readable words, members, programs and groups', async () => {
  const files = await setup().copy();
  const names = Object.keys(files ?? {});
  expect(names[0]).toBe('README.txt');
  expect(files?.['members.csv']).toContain('student@example.test');
  expect(names.some((n) => /^spaces\/alexander\/program-.+\.html$/.test(n))).toBe(true);
  expect(files?.['community/rope-book-club.html']).toContain('What did you take from chapter one?');
  const groups = names.filter((n) => n.startsWith('community/')).map((n) => files?.[n]).join('');
  expect(groups).toContain('Hello! I am new here.');
  expect(groups).toContain('Welcome! Jute, 6 mm, eight metres long.');
  expect(files?.['community/meetings.csv']).toContain('Chapter one');
});

it('never holds a private message between two members', async () => {
  const all = Object.values((await setup().copy()) ?? {}).join('');
  expect(all).not.toContain('See you at the book club on Thursday?');
});

it('one organization never gets the data of another', async () => {
  const { db, copy } = setup();
  const fiddle = await copy('old-time-fiddle');
  const names = Object.keys(fiddle ?? {});
  expect(names.filter((n) => n.startsWith('spaces/')).every((n) => /^spaces\/(old-time-fiddle|fiddle)\//.test(n))).toBe(true);
  expect(Object.values(fiddle ?? {}).join('')).not.toContain('What did you take from chapter one?');

  const discover = Object.entries((await copy()) ?? {});
  expect(discover.some(([n]) => n.startsWith('spaces/fiddle/'))).toBe(false);
  const fiddleOnly = db.personProfiles.filter((p) => p.organizationId === FIDDLE_IDS.organization).map((p) => p.displayName);
  const inDiscover = db.personProfiles.filter((p) => p.organizationId === SEED_IDS.hub).map((p) => p.displayName);
  const members = discover.find(([n]) => n === 'members.csv')?.[1] ?? '';
  for (const name of fiddleOnly.filter((n) => !inDiscover.includes(n))) expect(members).not.toContain(name);
});

it('a space, an unknown name: no copy', async () => {
  const { copy } = setup();
  expect(await copy('alexander')).toBeNull();
  expect(await copy('nobody')).toBeNull();
});

it('files come after the words, and the page links to them', async () => {
  const { db, copy } = setup();
  addPhoto(db);
  const files = (await copy()) ?? {};
  const names = Object.keys(files);
  const photo = names.find((n) => files[n] === 'hub/photo.jpg') ?? '';
  expect(photo).toMatch(/^community\/files\/.+\.jpg$/);
  expect(names.filter((n) => n.startsWith('community/') && n.endsWith('.html')).some((n) => files[n]?.includes(photo.slice('community/'.length)))).toBe(true);
  const firstFile = names.findIndex((n) => n.includes('/files/'));
  expect(names.slice(firstFile).every((n) => n.includes('/files/'))).toBe(true);
  expect(files['missing-files.txt']).toBeUndefined();
});

it.each<[string, Partial<CopyDeps>, string]>([
  ['cannot be read', { open: () => Promise.reject(new Error('gone')) }, 'could not be read'],
  ['time is up', { until: NOW }, 'no time left'],
  ['bigger than the room left', { open: async () => ({ size: 9e9, body: bytes('x') }) }, 'the copy is full'],
  [
    'breaks half way',
    {
      open: async () => ({
        size: null,
        body: (async function* () {
          yield* bytes('half');
          throw new Error('connection lost');
        })(),
      }),
    },
    'cut off, not complete',
  ],
])('a file that %s is named, the rest of the copy is whole', async (_name, over, why) => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const { db, copy } = setup(over);
  addPhoto(db);
  const files = await copy();
  expect(files?.['missing-files.txt']).toMatch(new RegExp(`community/files/.+\\.jpg: ${why}`));
  expect(files?.['members.csv']).toContain('student@example.test');
  log.mockRestore();
});
