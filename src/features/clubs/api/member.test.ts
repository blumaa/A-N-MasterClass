import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { clubBySlug, clubCards, clubMembership, myClubs, type MembershipCommand } from './member';

const NOW = new Date('2026-12-24T12:00:00Z');
let repo: FakeRepo;
let clubId: string;

const as = async (id: string | null, space = 'natasha') => (await resolveViewer(repo, space, id))!;
const run = async (op: MembershipCommand['op'], who: string | null = SEED_IDS.student, space?: string) =>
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

  it('names a first-time person in Discover, never by their whole email', async () => {
    const kim = await repo.createProfile('kim@example.test');
    await run('join', kim.id);
    expect((await repo.spaceProfile(SEED_IDS.hub, kim.id))?.displayName).toBe('kim');
  });

  it('refuses visitors, other spaces and drafts', async () => {
    expect(await run('join', null)).toEqual({ ok: false, error: 'forbidden' });
    expect(await run('join', SEED_IDS.student, 'alexander')).toEqual({ ok: false, error: 'not_found' });
    await repo.updateProduct(clubId, { status: 'draft' });
    expect(await run('join')).toEqual({ ok: false, error: 'not_found' });
  });
});
