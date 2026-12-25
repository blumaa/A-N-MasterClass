import { expect, it } from 'vitest';
import { emptyDb } from '@/lib/data/fake/db';
import { createFakeRepo } from '@/lib/data/fake/fakeRepo';
import { cheapestOffers } from './cheapestOffers';

it('cheapest published offer per product; drafts do not count', async () => {
  const repo = createFakeRepo(emptyDb());
  const product = await repo.createProduct({ spaceId: 's1', kind: 'program', slug: 'a', title: 'A' });
  const draftOnly = await repo.createProduct({ spaceId: 's1', kind: 'program', slug: 'b', title: 'B' });
  const offer = async (slug: string, priceCents: number, productId: string, status: 'draft' | 'published') => {
    const o = await repo.createOffer({ spaceId: 's1', slug, title: slug, priceCents, currency: 'EUR' });
    await repo.setOfferItems(o.id, [{ productId, accessGroupId: null }]);
    await repo.updateOffer(o.id, { status });
  };
  await offer('high', 900, product.id, 'published');
  await offer('low', 500, product.id, 'published');
  await offer('lowest', 100, product.id, 'draft');
  await offer('hidden', 100, draftOnly.id, 'draft');

  const found = await cheapestOffers(repo, 's1');
  expect(found.get(product.id)?.slug).toBe('low');
  expect(found.has(draftOnly.id)).toBe(false);
});
