// Studio offers DAL (G13, G23): CRUD, linked products (programs, coaching; never a community, G29), publish. offers.manage only (G15).
// Price arrives as cents (the form parser turns "49,95" into 4995); slug/price limits are
// enforced by the repo constraint and reported as invalid.
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import type { Currency } from '@/lib/commerce/money';
import {
  INSTALLMENT_LIMITS,
  recurringTermsError,
  TRIAL_DAYS_MAX,
  type RecurringTerms,
  type TermsError,
} from '@/lib/commerce/recurring';
import type { CommandResult } from '@/lib/data/commandResult';
import { CLUB_NOT_SOLD, COMMUNITY_NOT_SOLD, ConstraintError, OFFER_LINK_SELF, OFFER_LINK_SPACE } from '@/lib/data/errors';
import type { Repo } from '@/lib/data/repo';
import type { Offer, OfferItem, ProductKind } from '@/lib/data/types';

export type StudioOfferRow = { offer: Offer; productCount: number; sold: number };
export type StudioOfferDetail = {
  offer: Offer;
  items: OfferItem[];
  /** Products buyers can get. No community: any purchase gives it free (G29). */
  products: { id: string; title: string; kind: ProductKind }[];
  /** Other offers of the space, to pick a bump or upsell from (G23). */
  others: Pick<Offer, 'id' | 'title' | 'currency' | 'status' | 'kind'>[];
};

type Fields = { title: string; slug: string; priceCents: number; currency: Currency };
/** Price type (G5): one-time, subscription or payment plan. */
export type OfferTerms = Omit<RecurringTerms, 'priceCents' | 'currency'>;

export type OfferCommand =
  | ({ op: 'create' } & Fields)
  | ({ op: 'update'; offerId: string; description: string; terms: OfferTerms } & Fields)
  | { op: 'setProducts'; offerId: string; items: OfferItem[] }
  | { op: 'setLinks'; offerId: string; bumpOfferId: string | null; upsellOfferId: string | null }
  | { op: 'publish' | 'unpublish' | 'delete'; offerId: string };

const OK: CommandResult = { ok: true };
const invalid = (message: string): CommandResult => ({ ok: false, error: 'invalid', message });

export async function studioOffers(repo: Repo, viewer: Viewer): Promise<StudioOfferRow[] | null> {
  if (!viewerCan(viewer, 'offers.manage')) return null;
  const [offers, orders] = await Promise.all([repo.offers(viewer.space.id), repo.orders(viewer.space.id)]);
  const items = await Promise.all(offers.map((o) => repo.offerItems(o.id)));
  const sold = new Map<string, number>();
  for (const o of orders) if (o.status !== 'created') sold.set(o.offerId, (sold.get(o.offerId) ?? 0) + 1);
  return offers.map((offer, i) => ({ offer, productCount: items[i]!.length, sold: sold.get(offer.id) ?? 0 }));
}

async function ownOffer(repo: Repo, viewer: Viewer, offerId: string): Promise<Offer | null> {
  const offer = await repo.offer(offerId);
  return offer && offer.spaceId === viewer.space.id ? offer : null;
}

export async function studioOffer(repo: Repo, viewer: Viewer, offerId: string): Promise<StudioOfferDetail | null> {
  if (!viewerCan(viewer, 'offers.manage')) return null;
  const offer = await ownOffer(repo, viewer, offerId);
  if (!offer) return null;
  const [items, products, offers] = await Promise.all([
    repo.offerItems(offer.id),
    repo.products(viewer.space.id),
    repo.offers(viewer.space.id),
  ]);
  return {
    offer,
    items,
    products: products.filter((p) => p.kind !== 'community' && p.kind !== 'club').map(({ id, title, kind }) => ({ id, title, kind })),
    others: offers
      .filter((o) => o.id !== offer.id)
      .map(({ id, title, currency, status, kind }) => ({ id, title, currency, status, kind })),
  };
}

export async function editOffers(repo: Repo, viewer: Viewer, cmd: OfferCommand): Promise<CommandResult> {
  if (!viewerCan(viewer, 'offers.manage')) return { ok: false, error: 'forbidden' };
  try {
    if (cmd.op === 'create') {
      const title = cmd.title.trim();
      if (!title) return invalid('Title is required.');
      const offer = await repo.createOffer({ spaceId: viewer.space.id, title, slug: cmd.slug, priceCents: cmd.priceCents, currency: cmd.currency });
      return { ok: true, id: offer.id };
    }
    const offer = await ownOffer(repo, viewer, cmd.offerId);
    if (!offer) return { ok: false, error: 'not_found' };
    return await apply(repo, offer, cmd);
  } catch (e) {
    if (e instanceof ConstraintError) return invalid(constraintMessage(e));
    throw e;
  }
}

async function apply(repo: Repo, offer: Offer, cmd: Exclude<OfferCommand, { op: 'create' }>): Promise<CommandResult> {
  switch (cmd.op) {
    case 'update': {
      const title = cmd.title.trim();
      if (!title) return invalid('Title is required.');
      const terms: RecurringTerms = { ...cmd.terms, priceCents: cmd.priceCents, currency: cmd.currency };
      const termsError = recurringTermsError(terms);
      if (termsError) return invalid(termsMessage(termsError, terms));
      await repo.updateOffer(offer.id, {
        title,
        slug: cmd.slug,
        description: cmd.description.trim() || null,
        ...terms,
        // Bumps are one-time only (pricing ignores them otherwise); drop a stale one.
        ...(terms.kind === 'one_time' ? {} : { bumpOfferId: null }),
      });
      return OK;
    }
    case 'setProducts':
      if (offer.status === 'published' && cmd.items.length === 0) {
        return invalid('A published offer needs at least one product. Unpublish it first.');
      }
      await repo.setOfferItems(offer.id, cmd.items);
      return OK;
    case 'setLinks': {
      // Bump is one PayPal order with the offer, so one currency. The repo checks space and self.
      const bump = cmd.bumpOfferId === null ? null : await repo.offer(cmd.bumpOfferId);
      if (bump && (offer.kind !== 'one_time' || bump.kind !== 'one_time')) {
        return invalid('Order bumps work with one-time offers only.');
      }
      if (bump && bump.id !== offer.id && bump.spaceId === offer.spaceId && bump.currency !== offer.currency) {
        return invalid('The bump offer must use the same currency as this offer.');
      }
      await repo.updateOffer(offer.id, { bumpOfferId: cmd.bumpOfferId, upsellOfferId: cmd.upsellOfferId });
      return OK;
    }
    case 'publish':
      if ((await repo.offerItems(offer.id)).length === 0) return invalid('Link at least one product before publishing.');
      await repo.updateOffer(offer.id, { status: 'published' });
      return OK;
    case 'unpublish':
      await repo.updateOffer(offer.id, { status: 'draft' });
      return OK;
    case 'delete':
      await repo.deleteOffer(offer.id);
      return OK;
  }
}

const INTERVAL_NAMES = { week: 'Weekly', month: 'Monthly', year: 'Annual' } as const;

function termsMessage(error: TermsError, t: RecurringTerms): string {
  switch (error) {
    case 'price':
      return 'Subscriptions and payment plans need a price above 0.';
    case 'trial':
      return `Free trial: 1 to ${TRIAL_DAYS_MAX} days.`;
    case 'installments': {
      const interval = t.billingInterval ?? 'month';
      const { min, max } = INSTALLMENT_LIMITS[interval];
      return `${INTERVAL_NAMES[interval]} payment plans take ${min} to ${max} payments.`;
    }
    case 'terms':
      return 'Pick a billing interval. Payment plans have no free trial.';
  }
}

function constraintMessage(e: ConstraintError): string {
  if (/slug taken/.test(e.message)) return 'Another offer already uses this address.';
  if (/invalid slug/.test(e.message)) return 'Use lowercase letters, numbers and dashes for the address.';
  if (/price/.test(e.message)) return 'Enter a price between 0 and 99,999.99.';
  if (/orders/.test(e.message)) return 'This offer has orders and cannot be deleted. Unpublish it instead.';
  if (e.message === COMMUNITY_NOT_SOLD) return 'Communities come free with any purchase in this site. Pick programs or coaching.';
  if (e.message === CLUB_NOT_SOLD) return 'Clubs are free to join. Pick programs or coaching.';
  if (e.message === OFFER_LINK_SELF) return 'An offer cannot be its own bump or upsell.';
  if (e.message === OFFER_LINK_SPACE) return 'Pick offers of this site only.';
  if (/space/.test(e.message)) return 'Pick products of this site only.';
  if (/access group/.test(e.message)) return 'Pick an access group of that community.';
  return e.message;
}
