// Checkout DAL (G4, G23, G25, G28). Public: no viewer needed, the buyer may be a guest.
// Price and currency always come from DB rows (offer, coupon, bump), never from the client.
import { randomUUID } from 'node:crypto';
import { WAIVER_VERSION } from '@/lib/commerce/waiver';
import type { Repo } from '@/lib/data/repo';
import type { BillingInterval, Currency, OfferKind, PaymentEnv } from '@/lib/data/types';
import type { ProviderChoice } from '@/lib/payments/forSpace';
import type { PaymentProvider } from '@/lib/payments/provider';
import { isEmail, normalizeEmail } from '@/lib/text/email';
import { fulfilOrder, type FulfilResult } from './fulfil';
import { checkoutBump, priceCheckout, type BumpInfo } from './pricing';
import { startSubscription } from './subscriptions';

export type CheckoutOffer = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  priceCents: number;
  currency: Currency;
  products: string[];
  /** Same order as `products`. */
  productIds: string[];
  /** Price type (G5): one-time, subscription or payment plan, with its billing terms. */
  kind: OfferKind;
  billingInterval: BillingInterval | null;
  trialDays: number | null;
  installments: number | null;
  /** Order bump offered on this checkout (G23), null = none. */
  bump: BumpInfo | null;
};

export type CheckoutInput = {
  offerSlug: string;
  email: string;
  waiverAccepted: boolean;
  marketingConsent: boolean;
  couponCode: string;
  withBump: boolean;
};

type Invalid = { ok: false; error: 'invalid'; message: string };
type NotFound = { ok: false; error: 'not_found' };

export type StartResult =
  | { ok: true; kind: 'provider'; providerOrderId: string }
  /** Recurring offer: the buyer approves this provider subscription in the popup. */
  | { ok: true; kind: 'subscription'; providerSubscriptionId: string }
  | { ok: true; kind: 'fulfilled'; fulfilment: FulfilResult }
  | Invalid
  | NotFound;

/** env = current credential env (G10): free orders on staging must not count as live. */
export type CheckoutDeps = { resolveProvider: () => Promise<ProviderChoice>; env: PaymentEnv };

export type CompleteResult = { ok: true; fulfilment: FulfilResult } | NotFound;

const invalid = (message: string): Invalid => ({ ok: false, error: 'invalid', message });

export async function checkoutOffer(repo: Repo, spaceId: string, slug: string): Promise<CheckoutOffer | null> {
  const offer = await repo.offerBySlug(spaceId, slug);
  if (!offer || offer.status !== 'published') return null;
  const [items, bump] = await Promise.all([repo.offerItems(offer.id), checkoutBump(repo, offer)]);
  const found = (await Promise.all(items.map((item) => repo.product(item.productId)))).flatMap((p) => (p ? [p] : []));
  return {
    id: offer.id,
    slug: offer.slug,
    title: offer.title,
    description: offer.description,
    priceCents: offer.priceCents,
    currency: offer.currency,
    products: found.map((p) => p.title),
    productIds: found.map((p) => p.id),
    kind: offer.kind,
    billingInterval: offer.billingInterval,
    trialDays: offer.trialDays,
    installments: offer.installments,
    bump,
  };
}

/** Titles of the offer's products the profile already holds an active grant on (checkout page notice). */
export async function ownedProductTitles(repo: Repo, spaceId: string, offer: CheckoutOffer, profileId: string, now: Date): Promise<string[]> {
  const held = new Set((await repo.grants(spaceId, profileId, now)).map((g) => g.productId));
  return offer.products.filter((_, i) => held.has(offer.productIds[i]!));
}

export async function startCheckout(
  repo: Repo,
  deps: CheckoutDeps,
  spaceId: string,
  input: CheckoutInput,
  now: Date,
): Promise<StartResult> {
  const email = normalizeEmail(input.email);
  if (!isEmail(email)) return invalid('Enter a valid email address.');
  if (!input.waiverAccepted) return invalid('Please confirm the withdrawal waiver to continue.');
  const offer = await checkoutOffer(repo, spaceId, input.offerSlug);
  if (!offer) return { ok: false, error: 'not_found' };

  const priced = await priceCheckout(repo, spaceId, offer, input, email, now);
  if (!priced.ok) return invalid(priced.message);
  const { quote } = priced;

  const order = {
    spaceId,
    offerId: offer.id,
    email,
    amountCents: quote.totalCents,
    currency: offer.currency,
    couponId: quote.couponId,
    discountCents: quote.discountCents,
    bumpOfferId: quote.bump?.id ?? null,
    bumpCents: quote.bump?.priceCents ?? 0,
    waiverVersion: WAIVER_VERSION,
    waiverAcceptedAt: now,
    marketingConsent: input.marketingConsent,
    createdAt: now,
  };

  // Recurring offers are never free (offers_recurring_terms), so only one-time orders end here.
  if (quote.totalCents === 0) {
    const row = await repo.createOrder({ ...order, provider: 'free', providerOrderId: `free-${randomUUID()}`, livemode: deps.env === 'live' });
    return { ok: true, kind: 'fulfilled', fulfilment: await fulfilOrder(repo, row, null, now) };
  }

  const choice = await deps.resolveProvider();
  if (choice.kind === 'not_set_up') return invalid('Payments are not set up for this site yet.');
  if (offer.kind !== 'one_time') {
    const buyer = { email, marketingConsent: input.marketingConsent };
    const providerSubscriptionId = await startSubscription(repo, choice.provider, choice.livemode, spaceId, offer, buyer, now);
    return { ok: true, kind: 'subscription', providerSubscriptionId };
  }
  const providerOrderId = await choice.provider.createOrder({
    lines: quote.lines,
    discountCents: quote.discountCents,
    currency: offer.currency,
    description: offer.title,
    referenceId: offer.id,
    requestId: randomUUID(),
  });
  await repo.createOrder({ ...order, provider: choice.provider.name, providerOrderId, livemode: choice.livemode });
  return { ok: true, kind: 'provider', providerOrderId };
}

export type CouponPreview = { ok: true; code: string; discountCents: number } | { ok: false; message: string };

/** "Apply" button: shows the discount before paying. startCheckout checks again with the email. */
export async function previewCoupon(repo: Repo, spaceId: string, offerSlug: string, code: string, now: Date): Promise<CouponPreview> {
  const offer = await checkoutOffer(repo, spaceId, offerSlug);
  if (!offer) return { ok: false, message: 'This offer is no longer available.' };
  const priced = await priceCheckout(repo, spaceId, offer, { couponCode: code, withBump: false }, null, now);
  if (!priced.ok) return priced;
  return { ok: true, code: code.trim().toUpperCase(), discountCents: priced.quote.discountCents };
}

/** Coupon from the checkout link (Kajabi `coupon_code`). null = no single code in the link. */
export type LinkCoupon = { code: string; result: CouponPreview };

export async function couponFromLink(
  repo: Repo,
  spaceId: string,
  offerSlug: string,
  param: string | string[] | undefined,
  now: Date,
): Promise<LinkCoupon | null> {
  const code = typeof param === 'string' ? param.trim() : '';
  if (!code) return null;
  return { code, result: await previewCoupon(repo, spaceId, offerSlug, code, now) };
}

/** Called after the buyer approved. Capture is keyed on our order id, so a retry never charges twice. */
export async function completeCheckout(
  repo: Repo,
  provider: PaymentProvider,
  spaceId: string,
  providerOrderId: string,
  now: Date,
): Promise<CompleteResult> {
  const order = await repo.orderByProviderId(provider.name, providerOrderId);
  if (!order || order.spaceId !== spaceId) return { ok: false, error: 'not_found' };
  if (order.status !== 'created') return { ok: true, fulfilment: await fulfilOrder(repo, order, null, now) };
  const capture = await provider.captureOrder(providerOrderId, `capture-${order.id}`);
  return { ok: true, fulfilment: await fulfilOrder(repo, order, capture, now) };
}
