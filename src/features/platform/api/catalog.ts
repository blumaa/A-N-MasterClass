// Discover Kinbaku catalog (umbrella page): live spaces with an address, each with its Programs
// and Coaching products, and its published Clubs (G32: free to join, no offer; joined = owned). Community is not sold (G29): free hub + any grant opens the space one. Available = has a published offer; Buy opens the space checkout
// of the cheapest one. Owned (signed in, active grant) = opens on the space. Signed in, every link to a space
// goes through the hand-off so the person stays signed in there (sessions are per domain).
// One space's Library lists the same available items (availableHere).
// Status is checked here too: RLS shows drafts to staff and super admins.
import { checkoutPath } from '@/lib/commerce/paths';
import { FREE_LABEL, priceTermsLabel } from '@/lib/commerce/recurring';
import type { Repo } from '@/lib/data/repo';
import type { Offer, Product, Space } from '@/lib/data/types';
import { platformOpenHref } from '@/lib/platformPaths';
import { spaceLinks } from './addresses';

export const CATALOG_KINDS = ['program', 'coaching', 'club'] as const;
export type CatalogKind = (typeof CATALOG_KINDS)[number];

/** price null = owned. href: the way in (checkout, club page, or the product when owned). pageHref: the product's own page. */
export type CatalogItem = {
  id: string;
  kind: CatalogKind;
  title: string;
  subtitle: string | null;
  coverSrc: string | null;
  price: string | null;
  href: string;
  pageHref: string;
};
export type CatalogTab = { kind: CatalogKind; owned: CatalogItem[]; available: CatalogItem[] };
/** address: shown host. siteHref: link to the site (hand-off when signed in). */
export type CatalogSpace = { slug: string; name: string; address: string; siteHref: string; logoSrc: string | null; tabs: CatalogTab[] };

export type ProductContext = {
  /** Signed-in person, else null. */
  profileId: string | null;
  now: Date;
  /** Member page of a product on its space, e.g. /programs/<slug>. */
  memberPath: (kind: CatalogKind, slug: string) => string;
  /** Public URL of a `site` bucket image (cover, logo). */
  imageSrc: (path: string) => string;
};
export type CatalogContext = ProductContext & { platformOrigin: string };

const isCatalogKind = (kind: string): kind is CatalogKind => (CATALOG_KINDS as readonly string[]).includes(kind);

/** Cheapest published offer per product id. */
async function cheapestOffers(repo: Repo, spaceId: string): Promise<Map<string, Offer>> {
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

/** Link to a path on the space: signed in = hand-off (stays signed in), signed out = plain address. */
const spaceLink = (space: Space, address: string, ctx: CatalogContext) => (path: string): string =>
  ctx.profileId ? platformOpenHref(space.slug, path) : address + path;

async function spaceTabs(repo: Repo, space: Space, link: (path: string) => string, ctx: ProductContext): Promise<CatalogTab[]> {
  const [products, cheapest, grants, clubs] = await Promise.all([
    repo.products(space.id),
    cheapestOffers(repo, space.id),
    ctx.profileId ? repo.grants(space.id, ctx.profileId, ctx.now) : Promise.resolve([]),
    ctx.profileId ? repo.clubsJoined(ctx.profileId) : Promise.resolve([]),
  ]);
  const held = new Set([...grants.map((g) => g.productId), ...clubs.map((c) => c.clubId)]);
  const itemOf = (p: Product, kind: CatalogKind, price: string | null, href?: string): CatalogItem => {
    const pageHref = link(ctx.memberPath(kind, p.slug));
    return {
      id: p.id,
      kind,
      title: p.title,
      subtitle: p.subtitle,
      coverSrc: p.coverPath ? ctx.imageSrc(p.coverPath) : null,
      price,
      href: href ?? pageHref,
      pageHref,
    };
  };
  const tabs = CATALOG_KINDS.map((kind): CatalogTab => ({ kind, owned: [], available: [] }));
  for (const p of products) {
    if (p.status !== 'published' || !isCatalogKind(p.kind)) continue;
    const tab = tabs[CATALOG_KINDS.indexOf(p.kind)];
    const offer = cheapest.get(p.id);
    if (held.has(p.id)) tab?.owned.push(itemOf(p, p.kind, null));
    else if (p.kind === 'club') tab?.available.push(itemOf(p, p.kind, FREE_LABEL));
    else if (offer) tab?.available.push(itemOf(p, p.kind, priceTermsLabel(offer, space.locale), link(checkoutPath(offer.slug))));
  }
  return tabs.filter((t) => t.owned.length + t.available.length > 0);
}

/** Library of one space: what the person can still buy or join there. Links stay on the space. */
export const availableHere = async (repo: Repo, space: Space, ctx: ProductContext): Promise<CatalogItem[]> =>
  (await spaceTabs(repo, space, (path) => path, ctx)).flatMap((t) => t.available);

export async function discoverCatalog(repo: Repo, ctx: CatalogContext): Promise<CatalogSpace[]> {
  const live = (await repo.spaces()).filter((s) => s.status === 'live');
  const links = (await spaceLinks(repo, ctx.platformOrigin, live)).flatMap((l) => (l.address ? [{ space: l.space, address: l.address }] : []));
  return Promise.all(
    links.map(async ({ space, address }) => {
      const link = spaceLink(space, address, ctx);
      const [tabs, branding] = await Promise.all([spaceTabs(repo, space, link, ctx), repo.branding(space.id)]);
      const logoPath = branding?.logoPath ?? null;
      const siteHref = ctx.profileId ? link('/') : address;
      return { slug: space.slug, name: space.name, address, siteHref, logoSrc: logoPath ? ctx.imageSrc(logoPath) : null, tabs };
    }),
  );
}
