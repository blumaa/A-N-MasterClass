import { describe, expect, it } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo } from './fake/fakeRepo';
import { SEED_IDS, seedDb } from './fake/seed';
import { heldProducts } from './held';

const NOW = new Date('2026-11-10T12:00:00Z');

describe('heldProducts', () => {
  it('lists published products of a kind the viewer holds', async () => {
    const repo = createFakeRepo(seedDb(NOW));
    const as = async (who: string | null) => (await resolveViewer(repo, 'alexander', who))!;
    const coaching = async (who: string | null) => (await heldProducts(repo, await as(who), 'coaching', NOW)).map((p) => p.id);
    expect(await coaching(SEED_IDS.student)).toEqual([SEED_IDS.coaching]);
    expect(await coaching(SEED_IDS.assistant)).toEqual([]);
    expect(await coaching(null)).toEqual([]);
    repo.db.products.find((p) => p.id === SEED_IDS.coaching)!.status = 'draft';
    expect(await coaching(SEED_IDS.student)).toEqual([]);
  });
});
