import { beforeEach, describe, expect, it } from 'vitest';
import type { Product } from '../types';
import { createFakeRepo, type FakeRepo } from './fakeRepo';
import { SEED_IDS, seedDb } from './seed';

const NOW = new Date('2026-12-24T12:00:00Z');
const HUB = SEED_IDS.hubCommunity;
let repo: FakeRepo;
let club: Product;

const make = (slug: string, title: string) => repo.createProduct({ spaceId: SEED_IDS.natasha, kind: 'club', slug, title });
const groupOf = async (clubId: string) => (await repo.accessGroups(HUB)).find((g) => g.clubId === clubId);
const channelsOf = async (clubId: string) => {
  const group = await groupOf(clubId);
  return (await repo.channels(HUB)).filter((c) => c.accessGroupId === group?.id);
};

beforeEach(async () => {
  repo = createFakeRepo(seedDb(NOW));
  club = await make('book-club', 'Book club');
});

describe('clubs (G32)', () => {
  it('a new club gets its hub group and one channel; a space has many clubs beside its own group', async () => {
    const film = await make('film-club', 'Film club');
    await repo.createAccessGroup({ communityId: HUB, title: 'Natasha', spaceId: SEED_IDS.natasha });
    expect(await groupOf(club.id)).toMatchObject({ title: 'Book club', spaceId: SEED_IDS.natasha, isDefault: false });
    expect(await groupOf(film.id)).toMatchObject({ title: 'Film club' });
    expect((await channelsOf(club.id)).map((c) => c.title)).toEqual(['Book club']);
  });

  it('rename reaches the group, and the channel while it has the club name', async () => {
    await repo.updateProduct(club.id, { title: 'Reading club' });
    expect((await groupOf(club.id))?.title).toBe('Reading club');
    const [channel] = await channelsOf(club.id);
    expect(channel!.title).toBe('Reading club');
    await repo.updateChannel(channel!.id, { title: 'Chat corner' });
    await repo.updateProduct(club.id, { title: 'Novel club' });
    expect((await channelsOf(club.id)).map((c) => c.title)).toEqual(['Chat corner']);
  });

  it('join and leave, twice is fine', async () => {
    await repo.updateProduct(club.id, { status: 'published' });
    await repo.joinClub(club.id, SEED_IDS.student);
    await repo.joinClub(club.id, SEED_IDS.student);
    expect((await repo.clubMembers(club.id)).map((m) => m.profileId)).toEqual([SEED_IDS.student]);
    expect((await repo.clubsJoined(SEED_IDS.student)).map((m) => m.clubId)).toEqual([club.id]);
    await repo.leaveClub(club.id, SEED_IDS.student);
    await repo.leaveClub(club.id, SEED_IDS.student);
    expect(await repo.clubMembers(club.id)).toEqual([]);
  });

  it('nobody joins a draft club or a program', async () => {
    await expect(repo.joinClub(club.id, SEED_IDS.student)).rejects.toThrow('not a published club');
    await expect(repo.joinClub(SEED_IDS.program, SEED_IDS.student)).rejects.toThrow('not a published club');
  });

  it('delete removes the club, its members, group and channel; other products stay', async () => {
    await repo.updateProduct(club.id, { status: 'published' });
    await repo.joinClub(club.id, SEED_IDS.student);
    const group = (await groupOf(club.id))!;
    await repo.deleteClub(club.id);
    expect(await repo.product(club.id)).toBeNull();
    expect(await repo.accessGroup(group.id)).toBeNull();
    expect((await repo.channels(HUB)).some((c) => c.accessGroupId === group.id)).toBe(false);
    expect(await repo.clubsJoined(SEED_IDS.student)).toEqual([]);
    await repo.deleteClub(SEED_IDS.program);
    expect(await repo.product(SEED_IDS.program)).not.toBeNull();
  });

  it('clubs are not sold in offers', async () => {
    const offer = await repo.createOffer({ spaceId: SEED_IDS.natasha, slug: 'o', title: 'O', priceCents: 100, currency: 'EUR' });
    await expect(repo.setOfferItems(offer.id, [{ productId: club.id, accessGroupId: null }])).rejects.toThrow('clubs are not sold in offers');
  });

  it('member export lists clubs, erase leaves them', async () => {
    await repo.updateProduct(club.id, { status: 'published' });
    await repo.joinClub(club.id, SEED_IDS.student);
    expect(await repo.memberSpaceData(SEED_IDS.natasha, SEED_IDS.student)).toMatchObject({ clubs: [{ club: 'Book club' }] });
    await repo.eraseMemberSpace(SEED_IDS.natasha, SEED_IDS.student);
    expect(await repo.clubsJoined(SEED_IDS.student)).toEqual([]);
  });
});
