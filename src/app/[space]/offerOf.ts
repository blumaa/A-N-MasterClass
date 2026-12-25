// Offer of one product for a person who does not have it yet (program and coaching pages); null = not for sale.
import { memberPath } from '@/app/catalogPaths';
import { availableHere, type CatalogItem } from '@/features/platform/api/catalog';
import type { Viewer } from '@/lib/auth/viewer';
import { getRepo } from '@/lib/data/getRepo';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';

export async function offerOf(viewer: Viewer, productId: string, now: Date): Promise<CatalogItem | null> {
  const items = await availableHere(getRepo(), viewer.space, { profileId: viewer.profile?.id ?? null, now, memberPath, imageSrc: siteImageSrc });
  return items.find((i) => i.id === productId) ?? null;
}
