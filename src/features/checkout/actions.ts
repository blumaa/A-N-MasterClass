'use server';
// Checkout Server Actions (public: the buyer may be a guest). Space from Host (actionViewer),
// never from arguments. Arguments come from the browser: coerce, the DAL validates.
import { redirect } from 'next/navigation';
import { paymentsEnv } from '@/config/payments';
import { actionViewer } from '@/lib/auth/actionViewer';
import type { Viewer } from '@/lib/auth/viewer';
import { sessionsEnabled, startSession } from '@/lib/auth/session';
import { getServiceRepo } from '@/lib/data/getRepo';
import { claimPath, safeNext, setPasswordFor, setPasswordHref } from '@/lib/routes';
import { PaymentProviderError } from '@/lib/payments/provider';
import { spaceProvider } from '@/lib/payments/spaceProvider';
import { completeCheckout, previewCoupon, startCheckout, type CouponPreview } from './api/checkout';
import { claimAccount } from '@/lib/auth/claimAccount';
import type { FulfilResult } from './api/fulfil';
import { activateSubscription, cancelOwnSubscription, type ActivateResult, type CancelOutcome } from './api/subscriptions';
import { mailBuyer } from './mailBuyer';
import { thanksPath } from './paths';

export type StartCheckoutState =
  | { ok: true; providerOrderId: string }
  | { ok: true; providerSubscriptionId: string }
  | { ok: true; next: string }
  | { ok: false; message: string };
export type CompleteCheckoutState = { ok: true; next: string } | { ok: false; message: string; retry: boolean };

const GONE = 'This offer is no longer available.';

/** Buyer's viewer; null where nothing is sold (a closed organization, G50). */
async function buyingViewer(): Promise<Viewer | null> {
  const viewer = await actionViewer();
  return viewer?.closing ? null : viewer;
}

/** New buyer: signed in right away, then asked to set a password (G4). */
async function afterFulfil(spaceId: string, offerSlug: string, result: FulfilResult | ActivateResult): Promise<string> {
  if (result.status === 'pending') return thanksPath(offerSlug, 'pending');
  if (result.newBuyer) await mailBuyer(spaceId, result.newBuyer);
  if (!result.newBuyer || !sessionsEnabled()) return thanksPath(offerSlug, 'paid');
  await startSession(result.profileId);
  return thanksPath(offerSlug, 'welcome');
}

export async function startCheckoutAction(input: {
  offerSlug: string;
  email: string;
  waiverAccepted: boolean;
  marketingConsent: boolean;
  couponCode: string;
  withBump: boolean;
}): Promise<StartCheckoutState> {
  const viewer = await buyingViewer();
  if (!viewer) return { ok: false, message: GONE };
  const offerSlug = String(input.offerSlug);
  const result = await startCheckout(
    getServiceRepo(),
    { env: paymentsEnv(), resolveProvider: () => spaceProvider(viewer.space.id) },
    viewer.space.id,
    {
      offerSlug,
      email: String(input.email),
      waiverAccepted: input.waiverAccepted === true,
      marketingConsent: input.marketingConsent === true,
      couponCode: String(input.couponCode ?? ''),
      withBump: input.withBump === true,
    },
    new Date(),
  );
  if (!result.ok) return { ok: false, message: result.error === 'invalid' ? result.message : GONE };
  if (result.kind === 'provider') return { ok: true, providerOrderId: result.providerOrderId };
  if (result.kind === 'subscription') return { ok: true, providerSubscriptionId: result.providerSubscriptionId };
  return { ok: true, next: await afterFulfil(viewer.space.id, offerSlug, result.fulfilment) };
}

export async function applyCouponAction(offerSlug: string, code: string): Promise<CouponPreview> {
  const viewer = await buyingViewer();
  if (!viewer) return { ok: false, message: GONE };
  return previewCoupon(getServiceRepo(), viewer.space.id, String(offerSlug), String(code), new Date());
}

export async function completeCheckoutAction(offerSlug: string, providerOrderId: string): Promise<CompleteCheckoutState> {
  const viewer = await buyingViewer();
  const choice = viewer ? await spaceProvider(viewer.space.id) : null;
  if (!viewer || choice?.kind !== 'ready') return { ok: false, message: GONE, retry: false };
  try {
    const result = await completeCheckout(getServiceRepo(), choice.provider, viewer.space.id, String(providerOrderId), new Date());
    if (!result.ok) return { ok: false, message: GONE, retry: false };
    return { ok: true, next: await afterFulfil(viewer.space.id, String(offerSlug), result.fulfilment) };
  } catch (error) {
    // PayPal: a declined card lets the buyer pick another funding source (actions.restart()).
    if (error instanceof PaymentProviderError && error.issue === 'INSTRUMENT_DECLINED') {
      return { ok: false, message: 'Your payment method was declined. Please choose another one.', retry: true };
    }
    throw error;
  }
}

/** Buyer approved the subscription in PayPal (G5). The webhook activates it too if this never runs. */
export async function activateSubscriptionAction(
  offerSlug: string,
  providerSubscriptionId: string,
): Promise<CompleteCheckoutState> {
  const viewer = await actionViewer();
  const choice = viewer ? await spaceProvider(viewer.space.id) : null;
  if (!viewer || choice?.kind !== 'ready') return { ok: false, message: GONE, retry: false };
  const repo = getServiceRepo();
  const result = await activateSubscription(repo, choice.provider, viewer.space.id, String(providerSubscriptionId), new Date());
  if (!result) return { ok: false, message: GONE, retry: false };
  return { ok: true, next: await afterFulfil(viewer.space.id, String(offerSlug), result) };
}

/** Member cancels their own subscription (G5): access stays until the paid period ends. */
export async function cancelSubscriptionAction(subscriptionId: string): Promise<CancelOutcome> {
  const viewer = await actionViewer();
  if (!viewer?.profile) return 'not_found';
  const choice = await spaceProvider(viewer.space.id);
  if (choice.kind !== 'ready') return 'not_cancellable';
  const repo = getServiceRepo();
  return cancelOwnSubscription(repo, choice.provider, viewer.space.id, viewer.profile.id, String(subscriptionId), new Date());
}

/** Form post, not a link click: mail scanners that open links never use the token up. */
export async function claimAccountAction(form: FormData): Promise<void> {
  const token = String(form.get('token') ?? '');
  const next = safeNext(form.get('next'));
  const viewer = await actionViewer();
  const profileId = viewer ? await claimAccount(getServiceRepo(), viewer.space.id, token, new Date()) : null;
  if (!profileId) redirect(`${claimPath(token)}?error=1${next ? `&next=${encodeURIComponent(next)}` : ''}`);
  await startSession(profileId);
  redirect(next ? setPasswordFor(next) : setPasswordHref);
}
