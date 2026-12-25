// Non-program products (G18) the viewer holds.
import type { Viewer } from '@/lib/auth/viewer';
import type { Repo } from './repo';
import type { Product, ProductKind } from './types';

/** "Yours" on the space page: published products of one kind the viewer holds an active grant for. */
export async function heldProducts(repo: Repo, viewer: Viewer, kind: ProductKind, now: Date): Promise<Product[]> {
  const me = viewer.profile?.id;
  if (!me) return [];
  const products = (await repo.products(viewer.space.id)).filter((p) => p.kind === kind && p.status === 'published');
  const grants = await Promise.all(products.map((p) => repo.activeGrant(p.id, me, now)));
  return products.filter((_, i) => grants[i] !== null);
}
