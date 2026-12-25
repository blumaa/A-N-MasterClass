// Member page per catalog kind. Pages compose features, so the map lives here (Discover, Home, space page, checkout).
import { clubHref } from '@/features/clubs/paths';
import { coachingHref } from '@/features/coaching/paths';
import { CATALOG_KINDS, type CatalogKind } from '@/features/platform/api/catalog';
import { programHref } from '@/features/programs/paths';
import type { Product } from '@/lib/data/types';
import { spaceOffersHref } from '@/lib/routes';

const MEMBER_PATHS: Record<CatalogKind, (slug: string) => string> = { program: programHref, coaching: coachingHref, club: clubHref };

export const memberPath = (kind: CatalogKind, slug: string): string => MEMBER_PATHS[kind](slug);

const isCatalogKind = (kind: string): kind is CatalogKind => (CATALOG_KINDS as readonly string[]).includes(kind);

/** Where a buyer lands: the one thing they bought, else "Yours" on the space page. */
export const boughtHref = (products: readonly Pick<Product, 'kind' | 'slug'>[]): string => {
  const [only, ...rest] = products;
  return only && rest.length === 0 && isCatalogKind(only.kind) ? memberPath(only.kind, only.slug) : spaceOffersHref;
};
