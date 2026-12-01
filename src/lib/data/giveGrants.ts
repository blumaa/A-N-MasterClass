// Grant an offer's products: order fulfilment, subscription activation (G4, G5) and Studio People.
// SQL fulfil_order mirrors this.
import { grantIsActive } from './grants';
import type { Repo } from './repo';

/** What a grant comes from: an order, a subscription, or staff by hand (Studio People). */
export type GrantLink = { orderId: string } | { subscriptionId: string } | 'manual';

/**
 * Grants every product of the offers, once per product + access group: holding the default
 * group does not cover a VIP group. A live grant is kept. An expired grant that is still
 * active (subscription cancelled at period end) is revoked first, as fulfil_order does in SQL.
 * A purchase replaces a subscription grant with a permanent one, so a later cancel keeps it.
 * A manual grant keeps any live grant.
 */
export async function giveGrants(
  repo: Repo,
  profileId: string,
  offerIds: readonly string[],
  link: GrantLink,
  now: Date,
): Promise<void> {
  const items = (await Promise.all([...new Set(offerIds)].map((id) => repo.offerItems(id)))).flat();
  const done = new Set<string>();
  for (const { productId, accessGroupId } of items) {
    const key = `${productId}:${accessGroupId}`;
    if (done.has(key)) continue;
    done.add(key);
    const held = (await repo.grantsForProduct(productId)).filter(
      (g) => g.profileId === profileId && g.accessGroupId === accessGroupId && g.status === 'active',
    );
    const purchase = link !== 'manual' && 'orderId' in link;
    const keep = held.some((g) => grantIsActive(g, now) && !(purchase && g.subscriptionId !== null));
    if (keep) continue;
    for (const g of held) await repo.revokeGrant(g.id);
    const from = link === 'manual' ? { source: 'manual' as const } : { source: 'purchase' as const, ...link };
    await repo.createGrant({ productId, profileId, accessGroupId, ...from });
  }
}
