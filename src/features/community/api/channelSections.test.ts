import { beforeEach, describe, expect, it } from 'vitest';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { channelSections } from './channelSections';

const NOW = new Date('2026-11-10T12:00:00Z');
const HUB = SEED_IDS.hubCommunity;
let repo: FakeRepo;

beforeEach(() => {
  repo = createFakeRepo(seedDb(NOW));
});

const group = async (title: string, spaceId: string | null = null) =>
  (await repo.createAccessGroup({ communityId: HUB, title, ...(spaceId ? { spaceId } : {}) })).id;
const add = (accessGroupId: string, title: string) =>
  repo.createChannel({ communityId: HUB, accessGroupId, title, kind: 'feed', privacy: 'public', readOnly: false });
const shown = async () =>
  (await channelSections(repo, HUB, await repo.channels(HUB))).map((s) => [s.label, s.channels.map((c) => c.title)]);
const nameOf = (id: string) => repo.db.spaces.find((s) => s.id === id)!.name;

describe('channelSections (G31)', () => {
  it('only default group channels: one section, no heading', async () => {
    expect(await shown()).toEqual([[null, ['General']]]);
  });

  it('Public first, then one heading per space by name, channel order kept', async () => {
    const natasha = await group('N', SEED_IDS.natasha);
    const alexander = await group('A', SEED_IDS.alexander);
    await add(natasha, 'Tea');
    await add(alexander, 'Porch');
    await add(SEED_IDS.hubMembers, 'News');
    await add(alexander, 'Jam');
    const spaces = [
      [nameOf(SEED_IDS.alexander), ['Porch', 'Jam']],
      [nameOf(SEED_IDS.natasha), ['Tea']],
    ].toSorted((a, b) => String(a[0]).localeCompare(String(b[0])));
    expect(await shown()).toEqual([['Public', ['General', 'News']], ...spaces]);
  });

  it('heading is the current space name, not the name when the group was made', async () => {
    await add(await group('Old name', SEED_IDS.alexander), 'Porch');
    await repo.updateSpace(SEED_IDS.alexander, { name: 'New name' });
    expect((await shown()).map(([label]) => label)).toEqual(['Public', 'New name']);
  });

  it('group title when the space is hidden from the viewer, or the group has no space', async () => {
    await add(await group('Hidden space', SEED_IDS.alexander), 'Porch');
    await add(await group('VIP'), 'Backstage');
    repo.db.spaces = repo.db.spaces.filter((s) => s.id !== SEED_IDS.alexander);
    expect((await shown()).map(([label]) => label)).toEqual(['Public', 'Hidden space', 'VIP']);
  });

  it('club channels sit under their space heading, once (G32)', async () => {
    await repo.createProduct({ spaceId: SEED_IDS.alexander, kind: 'club', slug: 'book-club', title: 'Book club' });
    expect(await shown()).toEqual([['Public', ['General']], [nameOf(SEED_IDS.alexander), ['Book club']]]);
    await add(await group('A', SEED_IDS.alexander), 'Porch');
    expect(await shown()).toEqual([['Public', ['General']], [nameOf(SEED_IDS.alexander), ['Book club', 'Porch']]]);
    repo.db.spaces = repo.db.spaces.filter((s) => s.id !== SEED_IDS.alexander);
    expect((await shown()).map(([label]) => label)).toEqual(['Public', 'A']);
  });

  it('no channels: no sections; groups without a readable channel get no heading', async () => {
    await group('Empty', SEED_IDS.alexander);
    expect(await channelSections(repo, HUB, [])).toEqual([]);
    expect(await shown()).toEqual([[null, ['General']]]);
  });
});
