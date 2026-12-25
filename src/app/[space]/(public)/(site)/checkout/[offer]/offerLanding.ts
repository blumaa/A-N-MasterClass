// Page a buyer of this offer lands on (G36): the thing itself, or "Yours" on the space page.
import { boughtHref } from '@/app/catalogPaths';
import type { Repo } from '@/lib/data/repo';

export async function offerLanding(repo: Repo, productIds: readonly string[]): Promise<string> {
  const products = await Promise.all(productIds.map((id) => repo.product(id)));
  return boughtHref(products.filter((p) => p !== null));
}
