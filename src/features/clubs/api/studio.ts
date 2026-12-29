// Studio side of clubs (G32): club products and who joined. Gate: products.edit (G15).
// The club's Discover group and channel come and go with the product (DB triggers).
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import { cheapestOffers } from '@/lib/commerce/cheapestOffers';
import { FREE_LABEL, priceTermsLabel } from '@/lib/commerce/recurring';
import type { CommandResult } from '@/lib/data/commandResult';
import { CLUB_IN_USE, ConstraintError } from '@/lib/data/errors';
import { organizationNames, UNKNOWN_NAME } from '@/lib/data/names';
import type { ProductPatch, Repo } from '@/lib/data/repo';
import type { Product } from '@/lib/data/types';

/** price: "Free", or the cheapest published offer that sells it. */
export type ClubSummary = { club: Product; memberCount: number; price: string };
export type ClubPerson = { profileId: string; name: string; joinedAt: Date };
export type StudioClub = { club: Product; members: ClubPerson[] };

export async function studioClubs(repo: Repo, viewer: Viewer): Promise<ClubSummary[] | null> {
  if (!viewerCan(viewer, 'products.edit')) return null;
  const [products, offers] = await Promise.all([repo.products(viewer.space.id), cheapestOffers(repo, viewer.space.id)]);
  return Promise.all(
    products
      .filter((p) => p.kind === 'club')
      .map(async (club) => {
        const offer = offers.get(club.id);
        const price = offer ? priceTermsLabel(offer, viewer.space.locale) : FREE_LABEL;
        return { club, price, memberCount: (await repo.clubMembers(club.id)).length };
      }),
  );
}

/** The club when it belongs to the space, else null. */
export async function clubOf(repo: Repo, spaceId: string, productId: string): Promise<Product | null> {
  const p = await repo.product(productId);
  return p?.kind === 'club' && p.spaceId === spaceId ? p : null;
}

export async function studioClub(repo: Repo, viewer: Viewer, clubId: string): Promise<StudioClub | null> {
  if (!viewerCan(viewer, 'products.edit')) return null;
  const club = await clubOf(repo, viewer.space.id, clubId);
  if (!club) return null;
  const [members, names] = await Promise.all([repo.clubMembers(club.id), organizationNames(repo, viewer.space)]);
  return { club, members: members.map(({ profileId, joinedAt }) => ({ profileId, joinedAt, name: names.get(profileId) ?? UNKNOWN_NAME })) };
}

export type ClubCommand =
  | { op: 'createClub'; title: string; slug: string }
  | { op: 'updateProduct'; productId: string; patch: Pick<ProductPatch, 'title' | 'subtitle' | 'status' | 'coverPath'> }
  | { op: 'removeMember'; productId: string; profileId: string }
  | { op: 'deleteClub'; productId: string };

async function run(repo: Repo, spaceId: string, c: ClubCommand): Promise<string | undefined> {
  switch (c.op) {
    case 'createClub':
      return (await repo.createProduct({ spaceId, kind: 'club', slug: c.slug, title: c.title })).id;
    case 'updateProduct':
      return void (await repo.updateProduct(c.productId, c.patch));
    case 'removeMember':
      return void (await repo.leaveClub(c.productId, c.profileId));
    case 'deleteClub':
      return void (await repo.deleteClub(c.productId));
  }
}

const constraintMessage = (e: ConstraintError): string =>
  e.message === CLUB_IN_USE ? 'This club is in an offer, or someone has paid access to it. Unpublish it instead.' : e.message;

export async function editClubs(repo: Repo, viewer: Viewer, c: ClubCommand): Promise<CommandResult> {
  if (!viewer.profile || !viewerCan(viewer, 'products.edit')) return { ok: false, error: 'forbidden' };
  const spaceId = viewer.space.id;
  if (c.op !== 'createClub' && !(await clubOf(repo, spaceId, c.productId))) return { ok: false, error: 'not_found' };
  try {
    const id = await run(repo, spaceId, c);
    return id === undefined ? { ok: true } : { ok: true, id };
  } catch (e) {
    if (e instanceof ConstraintError) return { ok: false, error: 'invalid', message: constraintMessage(e) };
    throw e;
  }
}
