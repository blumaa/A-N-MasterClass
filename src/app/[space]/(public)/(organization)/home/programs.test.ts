import { describe, expect, it } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { homePrograms } from './programs';

const NOW = new Date('2026-12-25T12:00:00Z');

describe('homePrograms', () => {
  it('reads a program of another space with its progress, and drops what is gone', async () => {
    const repo = createFakeRepo(seedDb(NOW));
    const hub = (await resolveViewer(repo, 'discover', SEED_IDS.student))!;
    const space = (await repo.spaces()).find((s) => s.slug === 'alexander')!;
    const product = (await repo.productBySlug(space.id, 'shibari-101'))!;
    const found = await homePrograms(repo, hub, [{ product, space }, { product: { ...product, slug: 'gone' }, space }], { now: NOW, imageSrc: (p) => p });
    expect(found).toHaveLength(1);
    expect(found[0]!.total).toBeGreaterThan(0);
    expect(found[0]!.href).toContain('/open/alexander');
    expect(found[0]).toMatchObject({ id: product.id, space: space.name, coverSrc: null });
  });
});
