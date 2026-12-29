import { beforeEach, describe, expect, it } from 'vitest';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { myThings } from './myThings';

const NOW = new Date('2026-12-24T12:00:00Z');
let repo: FakeRepo;

const mine = (profileId: string) => myThings(repo, { organizationId: SEED_IDS.hub, platformOrigin: 'http://localhost:3000', profileId, now: NOW });
const names = async (profileId: string) => (await mine(profileId)).spaces.map((s) => s.space.name);
async function club(status: 'published' | 'draft') {
  const { id } = await repo.createProduct({ spaceId: SEED_IDS.natasha, kind: 'club', slug: 'book', title: 'Book club' });
  await repo.updateProduct(id, { status: 'published' });
  await repo.joinClub(id, SEED_IDS.student);
  await repo.updateProduct(id, { status });
}

beforeEach(() => {
  repo = createFakeRepo(seedDb(NOW));
  repo.db.grants = repo.db.grants.filter((g) => repo.db.products.find((p) => p.id === g.productId)?.spaceId === SEED_IDS.alexander);
});

describe('myThings', () => {
  it('collects held programs and coaching and joined clubs of every space', async () => {
    await club('published');
    const { spaces, products } = await mine(SEED_IDS.student);
    expect(spaces.map((s) => s.space.name)).toEqual(['Alexander', 'Natasha']);
    expect(products.program.map((p) => p.product.title)).toEqual(['Shibari 101', 'Pattern Pack']);
    expect(products.coaching.map((p) => p.product.title)).toEqual(['Private Coaching']);
    expect(products.club).toMatchObject([{ product: { title: 'Book club' }, space: { slug: 'natasha' } }]);
  });

  it('leaves out clubs taken back to draft and expired grants', async () => {
    await club('draft');
    for (const g of repo.db.grants) g.expiresAt = new Date(NOW.getTime() - 1);
    expect(await mine(SEED_IDS.student)).toEqual({ spaces: [], products: { program: [], coaching: [], club: [] } });
  });

  it('team spaces count, also drafts; a platform admin has none by being one', async () => {
    repo.db.spaces.find((s) => s.id === SEED_IDS.natasha)!.status = 'draft';
    expect(await names(SEED_IDS.natashaOwner)).toEqual(['Natasha']);
    expect(await names(SEED_IDS.platformAdmin)).toEqual([]);
  });

  it('a hidden space stays with its buyers, a draft does not', async () => {
    const space = repo.db.spaces.find((x) => x.id === SEED_IDS.alexander)!;
    const before = await names(SEED_IDS.student);
    expect(before).toContain(space.name);
    space.status = 'archived';
    expect(await names(SEED_IDS.student)).toEqual(before);
    space.status = 'draft';
    expect(await names(SEED_IDS.student)).not.toContain(space.name);
  });
});
