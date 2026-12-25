// What a product costs: its cheapest published offer. A product in none of them is not sold (a club is free then, G44).
import type { Repo } from '@/lib/data/repo';
import type { Offer } from '@/lib/data/types';

/** By product id. */
export async function cheapestOffers(repo: Repo, spaceId: string): Promise<Map<string, Offer>> {
  const offers = (await repo.offers(spaceId)).filter((o) => o.status === 'published');
  const items = await Promise.all(offers.map((o) => repo.offerItems(o.id)));
  const cheapest = new Map<string, Offer>();
  offers.forEach((offer, i) => {
    for (const { productId } of items[i] ?? []) {
      const best = cheapest.get(productId);
      if (!best || offer.priceCents < best.priceCents) cheapest.set(productId, offer);
    }
  });
  return cheapest;
}
