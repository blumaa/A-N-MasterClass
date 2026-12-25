import { describe, expect, it, vi } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { spaceOffersData } from './spaceOffersData';

vi.mock('server-only', () => ({}));

const NOW = new Date('2026-12-25T12:00:00Z');

async function offers(profileId: string | null) {
  const db = seedDb(NOW);
  // Two programs for sale: the one the student holds and a new one.
  const held = db.products.find((p) => p.slug === 'shibari-101')!;
  db.products.push({ ...held, id: 'new', slug: 'new', title: 'New' });
  db.offers.push({
    id: 'both', spaceId: held.spaceId, slug: 'both', title: 'Both', description: null, priceCents: 4900, currency: 'EUR', status: 'published',
    kind: 'one_time', billingInterval: null, trialDays: null, installments: null, bumpOfferId: null, upsellOfferId: null,
  });
  db.offerProducts.push(...[held.id, 'new'].map((productId) => ({ offerId: 'both', productId, accessGroupId: null })));
  const repo = createFakeRepo(db);
  return spaceOffersData(repo, (await resolveViewer(repo, 'alexander', profileId))!, NOW);
}

describe('spaceOffersData', () => {
  it('visitor: nothing is theirs, everything on offer shows', async () => {
    const data = await offers(null);
    expect(data).toMatchObject({ hasYours: false, signedIn: false });
    expect(data.available.map((i) => i.title)).toEqual(expect.arrayContaining(['Shibari 101', 'New']));
  });

  it('member: theirs, and only the rest is on offer', async () => {
    const data = await offers(SEED_IDS.student);
    expect(data.hasYours).toBe(true);
    const mine = new Set(data.yours.programs.map((p) => p.program.id));
    expect(mine.size).toBeGreaterThan(0);
    expect(data.available.map((i) => i.id)).toContain('new');
    expect(data.available.some((i) => mine.has(i.id))).toBe(false);
  });
});
