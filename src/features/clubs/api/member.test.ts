import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { clubBySlug, clubCards, clubMembership, myClubs } from './member';

const NOW = new Date('2026-12-24T12:00:00Z');
let repo: FakeRepo;
let clubId: string;

const as = async (id: string | null, space = 'natasha') => (await resolveViewer(repo, space, id))!;
const run = async (op: 'join' | 'leave', who: string | null = SEED_IDS.student, space?: string) =>
  clubMembership(repo, repo, await as(who, space), { op, clubId });

beforeEach(async () => {
  repo = createFakeRepo(seedDb(NOW));
  clubId = (await repo.createProduct({ spaceId: SEED_IDS.natasha, kind: 'club', slug: 'book-club', title: 'Book club' })).id;
  await repo.updateProduct(clubId, { status: 'published' });
  await repo.createProduct({ spaceId: SEED_IDS.natasha, kind: 'club', slug: 'draft-club', title: 'Draft club' });
});

describe('clubCards', () => {
  it('shows published clubs of the space to anyone, with who joined', async () => {
    expect(await clubCards(repo, await as(null))).toMatchObject([{ club: { title: 'Book club' }, joined: false }]);
    await run('join');
    expect(await clubCards(repo, await as(SEED_IDS.student))).toMatchObject([{ joined: true }]);
    expect((await myClubs(repo, await as(SEED_IDS.student))).map((c) => c.id)).toEqual([clubId]);
    expect(await clubCards(repo, await as(SEED_IDS.student, 'alexander'))).toEqual([]);
  });
});

describe('clubBySlug', () => {
  it('finds published clubs only', async () => {
    const v = await as(null);
    expect(await clubBySlug(repo, v, 'book-club')).toMatchObject({ club: { id: clubId }, joined: false });
    expect(await clubBySlug(repo, v, 'draft-club')).toBeNull();
    expect(await clubBySlug(repo, v, 'nope')).toBeNull();
  });
});

describe('clubMembership', () => {
  it('joins twice as one, then leaves', async () => {
    expect([await run('join'), await run('join')]).toEqual([{ ok: true }, { ok: true }]);
    expect(await repo.clubMembers(clubId)).toHaveLength(1);
    expect(await run('leave')).toEqual({ ok: true });
    expect(await repo.clubMembers(clubId)).toEqual([]);
  });

  it('names a first-time person in the organization, never by their whole email', async () => {
    const kim = await repo.createProfile('kim@example.test');
    await run('join', kim.id);
    expect((await repo.personProfile(SEED_IDS.hub, kim.id))?.displayName).toBe('kim');
  });

  it('member picks which emails to get; kept to their own row', async () => {
    await run('join');
    const student = await as(SEED_IDS.student);
    expect((await clubBySlug(repo, student, 'book-club'))?.emails).toEqual({ emailReminders: true, emailMessages: true });
    expect(await clubMembership(repo, repo, student, { op: 'emails', clubId, emailReminders: false, emailMessages: true })).toEqual({ ok: true });
    expect((await clubBySlug(repo, student, 'book-club'))?.emails).toEqual({ emailReminders: false, emailMessages: true });
    expect((await clubBySlug(repo, await as(null), 'book-club'))?.emails).toBeNull();
  });

  it('a paid club is bought, not joined (G44)', async () => {
    const offer = await repo.createOffer({ spaceId: SEED_IDS.natasha, slug: 'o', title: 'O', priceCents: 100, currency: 'EUR' });
    await repo.setOfferItems(offer.id, [{ productId: clubId, accessGroupId: null }]);
    await repo.updateOffer(offer.id, { status: 'published' });
    expect(await run('join')).toEqual({ ok: false, error: 'invalid', message: 'This club is paid. Buy it to join.' });
  });

  it('nothing new is joined in a closed organization (G50)', async () => {
    await repo.closeOrganization(SEED_IDS.hub);
    expect(await run('join')).toMatchObject({ ok: false, error: 'invalid' });
    expect(await repo.clubMembers(clubId)).toEqual([]);
  });

  it('refuses visitors, other spaces and drafts', async () => {
    expect(await run('join', null)).toEqual({ ok: false, error: 'forbidden' });
    expect(await run('join', SEED_IDS.student, 'alexander')).toEqual({ ok: false, error: 'not_found' });
    await repo.updateProduct(clubId, { status: 'draft' });
    expect(await run('join')).toEqual({ ok: false, error: 'not_found' });
  });
});
