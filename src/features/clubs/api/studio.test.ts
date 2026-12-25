import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { editClubs, studioClub, studioClubs, type ClubCommand } from './studio';

const NOW = new Date('2026-12-24T12:00:00Z');
let repo: FakeRepo;
let clubId: string;

const owner = async () => (await resolveViewer(repo, 'natasha', SEED_IDS.natashaOwner))!;
const student = async () => (await resolveViewer(repo, 'natasha', SEED_IDS.student))!;
const run = async (c: ClubCommand) => editClubs(repo, await owner(), c);
const publish = () => run({ op: 'updateProduct', productId: clubId, patch: { status: 'published' } });

beforeEach(async () => {
  repo = createFakeRepo(seedDb(NOW));
  const made = await run({ op: 'createClub', title: 'Book club', slug: 'book-club' });
  clubId = made.ok ? made.id! : '';
});

describe('studioClubs', () => {
  it('lists the clubs of this space with their member count', async () => {
    await publish();
    await repo.joinClub(clubId, SEED_IDS.student);
    expect((await studioClubs(repo, await owner()))!.map((c) => [c.club.title, c.club.status, c.memberCount])).toEqual([['Book club', 'published', 1]]);
    const alexander = (await resolveViewer(repo, 'alexander', SEED_IDS.alexanderOwner))!;
    expect(await studioClubs(repo, alexander)).toEqual([]);
  });

  it('shows the price of a sold club, and keeps it from being deleted (G44)', async () => {
    const price = async () => (await studioClubs(repo, await owner()))![0]!.price;
    expect(await price()).toBe('Free');
    const offer = await repo.createOffer({ spaceId: SEED_IDS.natasha, slug: 'o', title: 'O', priceCents: 1000, currency: 'EUR' });
    await repo.setOfferItems(offer.id, [{ productId: clubId, accessGroupId: null }]);
    await repo.updateOffer(offer.id, { status: 'published' });
    expect(await price()).toContain('10');
    expect(await run({ op: 'deleteClub', productId: clubId })).toMatchObject({ ok: false, error: 'invalid', message: expect.stringContaining('Unpublish it instead') });
  });

  it('is for editors only', async () => {
    expect(await studioClubs(repo, await student())).toBeNull();
    expect(await studioClub(repo, await student(), clubId)).toBeNull();
  });
});

describe('studioClub', () => {
  it('names members by space, then Discover, then a neutral label', async () => {
    await publish();
    await repo.ensureSpaceProfile({ spaceId: SEED_IDS.hub, profileId: SEED_IDS.assistant, displayName: 'Ignored' });
    for (const id of [SEED_IDS.student, SEED_IDS.assistant, SEED_IDS.alexanderOwner]) await repo.joinClub(clubId, id);
    const found = (await studioClub(repo, await owner(), clubId))!;
    expect(found.members.map((m) => m.name).toSorted()).toEqual(['Member', 'Robin (student)', 'Sam (assistant)']);
  });

  it('finds no club of another space, and no other product kind', async () => {
    const alexander = (await resolveViewer(repo, 'alexander', SEED_IDS.alexanderOwner))!;
    expect(await studioClub(repo, alexander, clubId)).toBeNull();
    expect(await studioClub(repo, alexander, SEED_IDS.patterns)).toBeNull();
  });
});

describe('editClubs', () => {
  it('creates a draft club', async () => {
    expect(await repo.product(clubId)).toMatchObject({ kind: 'club', status: 'draft', spaceId: SEED_IDS.natasha });
  });

  it('edits, removes a member, deletes', async () => {
    await publish();
    await repo.joinClub(clubId, SEED_IDS.student);
    expect(await run({ op: 'updateProduct', productId: clubId, patch: { title: 'Reading club' } })).toEqual({ ok: true });
    expect(await run({ op: 'removeMember', productId: clubId, profileId: SEED_IDS.student })).toEqual({ ok: true });
    expect(await studioClub(repo, await owner(), clubId)).toMatchObject({ club: { title: 'Reading club' }, members: [] });
    expect(await run({ op: 'deleteClub', productId: clubId })).toEqual({ ok: true });
    expect(await repo.product(clubId)).toBeNull();
  });

  it('refuses members, other spaces and other product kinds', async () => {
    const del: ClubCommand = { op: 'deleteClub', productId: clubId };
    expect(await editClubs(repo, await student(), del)).toEqual({ ok: false, error: 'forbidden' });
    const alexander = (await resolveViewer(repo, 'alexander', SEED_IDS.alexanderOwner))!;
    expect(await editClubs(repo, alexander, del)).toEqual({ ok: false, error: 'not_found' });
    expect(await editClubs(repo, alexander, { op: 'deleteClub', productId: SEED_IDS.patterns })).toEqual({ ok: false, error: 'not_found' });
    expect(await repo.product(clubId)).not.toBeNull();
  });

  it('reports a taken slug', async () => {
    expect(await run({ op: 'createClub', title: 'Again', slug: 'book-club' })).toMatchObject({ ok: false, error: 'invalid' });
  });
});
