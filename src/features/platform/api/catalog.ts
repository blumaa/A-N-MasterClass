// Catalog of what the spaces of one organization offer (G35, G36): published programs and coaching with a published offer, and
// published clubs (sold when in a published offer, else free to join, G44). Community is not sold (G29). Cards lead to the item's own page;
// that page has the one Buy / Join button (buyHref: checkout of the cheapest offer). Signed in, every link
// to another space goes through the hand-off so the person stays signed in there (sessions are per domain).
// Status is checked here too: RLS shows drafts to staff and platform admins.
import { cheapestOffers } from '@/lib/commerce/cheapestOffers';
import { checkoutPath } from '@/lib/commerce/paths';
import { FREE_LABEL, priceTermsLabel } from '@/lib/commerce/recurring';
import type { Repo } from '@/lib/data/repo';
import type { Product, Space } from '@/lib/data/types';
import { openSpaceHref } from '@/lib/organizationPaths';
import { spaceLinks } from './addresses';

export const CATALOG_KINDS = ['program', 'coaching', 'club'] as const;
export type CatalogKind = (typeof CATALOG_KINDS)[number];

/** pageHref: the item's own page. buyHref: checkout, or the club page when joining is free. owned: the person holds or joined it. */
export type CatalogItem = {
  id: string;
  kind: CatalogKind;
  title: string;
  subtitle: string | null;
  coverSrc: string | null;
  price: string;
  owned: boolean;
  buyHref: string;
  pageHref: string;
};
export type CatalogTab = { kind: CatalogKind; items: CatalogItem[] };
/** address: shown host. siteHref: link to the site (hand-off when signed in). text: written by the space's admin. */
export type CatalogSpace = { slug: string; name: string; text: string | null; address: string; siteHref: string; logoSrc: string | null; tabs: CatalogTab[] };

export type ProductContext = {
  /** Signed-in person, else null. */
  profileId: string | null;
  now: Date;
  /** Member page of a product on its space, e.g. /programs/<slug>. */
  memberPath: (kind: CatalogKind, slug: string) => string;
  /** Public URL of a `site` bucket image (cover, logo). */
  imageSrc: (path: string) => string;
};
export type CatalogContext = ProductContext & { organizationId: string; platformOrigin: string };

export const isCatalogKind = (kind: string): kind is CatalogKind => (CATALOG_KINDS as readonly string[]).includes(kind);

/** Link to a path on the space: signed in = hand-off (stays signed in), signed out = plain address. */
const spaceLink = (space: Space, address: string, ctx: CatalogContext) => (path: string): string =>
  ctx.profileId ? openSpaceHref(space.slug, path) : address + path;

async function spaceItems(
  repo: Repo,
  space: Space,
  link: (path: string) => string,
  ctx: ProductContext,
  shown: (p: Product) => boolean = () => true,
): Promise<CatalogItem[]> {
  const [products, cheapest, grants, clubs] = await Promise.all([
    repo.products(space.id),
    cheapestOffers(repo, space.id),
    ctx.profileId ? repo.grants(space.id, ctx.profileId, ctx.now) : Promise.resolve([]),
    ctx.profileId ? repo.clubsJoined(ctx.profileId) : Promise.resolve([]),
  ]);
  const held = new Set(grants.map((g) => g.productId));
  const joined = new Set(clubs.map((c) => c.clubId));
  const itemOf = (p: Product): CatalogItem | null => {
    if (p.status !== 'published' || !isCatalogKind(p.kind)) return null;
    const offer = cheapest.get(p.id);
    if (p.kind !== 'club' && !offer) return null;
    // Someone who left a club they still pay for joins again without buying.
    const sold = offer && !(p.kind === 'club' && held.has(p.id)) ? offer : null;
    const pageHref = link(ctx.memberPath(p.kind, p.slug));
    return {
      id: p.id,
      kind: p.kind,
      title: p.title,
      subtitle: p.subtitle,
      coverSrc: p.coverPath ? ctx.imageSrc(p.coverPath) : null,
      owned: (p.kind === 'club' ? joined : held).has(p.id),
      pageHref,
      ...(sold
        ? { price: priceTermsLabel(sold, space.locale), buyHref: link(checkoutPath(sold.slug)) }
        : { price: FREE_LABEL, buyHref: pageHref }),
    };
  };
  const items = products.filter(shown).map(itemOf).filter((i) => i !== null);
  return CATALOG_KINDS.flatMap((kind) => items.filter((i) => i.kind === kind));
}

/** One space: what the person can still buy or join there. Links stay on the space. */
export const availableHere = async (repo: Repo, space: Space, ctx: ProductContext): Promise<CatalogItem[]> =>
  (await spaceItems(repo, space, (path) => path, ctx)).filter((i) => !i.owned);

/** Home: what the signed-in person can still buy or join in these live spaces. Subtitle = the space. */
export async function availableIn(repo: Repo, spaces: readonly Space[], ctx: ProductContext): Promise<CatalogItem[]> {
  const found = await Promise.all(
    spaces
      .filter((s) => s.status === 'live')
      .map(async (space) => {
        const items = await spaceItems(repo, space, (path) => openSpaceHref(space.slug, path), ctx);
        return items.filter((i) => !i.owned).map((i) => ({ ...i, subtitle: space.name }));
      }),
  );
  return found.flat();
}

/** Front page of the organization. Each space's admin says what shows (G48). */
export async function discoverCatalog(repo: Repo, ctx: CatalogContext): Promise<CatalogSpace[]> {
  const live = (await repo.organizationSpaces(ctx.organizationId)).filter((s) => s.status === 'live');
  const links = (await spaceLinks(repo, ctx.platformOrigin, live)).flatMap((l) => (l.address ? [{ space: l.space, address: l.address }] : []));
  return Promise.all(
    links.map(async ({ space, address }) => {
      const link = spaceLink(space, address, ctx);
      const [items, branding] = await Promise.all([spaceItems(repo, space, link, ctx, (p) => p.onFrontPage), repo.branding(space.id)]);
      const tabs = CATALOG_KINDS.map((kind) => ({ kind, items: items.filter((i) => i.kind === kind) })).filter((t) => t.items.length > 0);
      const logoPath = branding?.logoPath ?? null;
      const siteHref = ctx.profileId ? link('/') : address;
      return { slug: space.slug, name: space.name, text: space.frontPageText, address, siteHref, logoSrc: logoPath ? ctx.imageSrc(logoPath) : null, tabs };
    }),
  );
}
