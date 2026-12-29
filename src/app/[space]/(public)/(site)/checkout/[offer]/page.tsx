// Branded checkout page for one offer (G11, G28). Price shown from the server; the order is
// created server-side from the offer row, never from anything the browser sends. A `coupon_code`
// query param pre-applies that coupon (Kajabi coupon links); the server checks it again on order.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ButtonLink } from '@/components/ui/links';
import { Card, CardBody, Heading, Stack, Text } from '@/components/ui/mds';
import {
  activateSubscriptionAction,
  applyCouponAction,
  completeCheckoutAction,
  startCheckoutAction,
} from '@/features/checkout/actions';
import { couponFromLink } from '@/features/checkout/api/checkout';
import { loadCheckout } from '@/features/checkout/api/load';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { CheckoutForm } from '@/features/checkout/components/CheckoutForm';
import { currentViewer } from '@/lib/auth/currentViewer';
import { COUPON_PARAM } from '@/lib/commerce/paths';
import { priceTermsLabel } from '@/lib/commerce/recurring';
import { getServiceRepo } from '@/lib/data/getRepo';
import { offerLanding } from './offerLanding';
import styles from './page.module.css';

type Props = PageProps<'/[space]/checkout/[offer]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { space, offer } = await params;
  const found = await loadCheckout(space, offer);
  return { title: found ? `Checkout: ${found.offer.title}` : 'Checkout', robots: { index: false } };
}

export default async function CheckoutPage({ params, searchParams }: Props) {
  const [{ space, offer: slug }, query] = await Promise.all([params, searchParams]);
  const found = await loadCheckout(space, slug);
  if (!found) {
    if (!(await currentViewer(space))?.closing) notFound();
    return <AuthPanel title="Nothing new can be bought" intro="This site has closed. What you already have stays in Home until the end date." />;
  }
  const { spaceId, offer, locale, payable, clientId, couponField, owned, buyerEmail } = found;
  const ownsAll = offer.products.length > 0 && owned.length === offer.products.length;
  const linkCoupon =
    payable && !ownsAll && couponField ? await couponFromLink(getServiceRepo(), spaceId, offer.slug, query[COUPON_PARAM], new Date()) : null;
  return (
    <div className={styles.layout}>
      <Stack gap="base">
        <Heading level={1} variant="title">
          {offer.title}
        </Heading>
        {offer.description ? <Text>{offer.description}</Text> : null}
        <Card>
          <CardBody>
            <Stack gap="tight">
              <Heading level={2} variant="subtitle">
                {priceTermsLabel(offer, locale)}
              </Heading>
              {offer.products.length > 0 ? (
                <>
                  <Text variant="eyebrow">Includes</Text>
                  <ul className={styles.products}>
                    {offer.products.map((title) => (
                      <li key={title}>
                        <Text tone="secondary">{owned.includes(title) ? `${title} (you already have this)` : title}</Text>
                      </li>
                    ))}
                  </ul>
                  {owned.length > 0 && !ownsAll ? (
                    <Text variant="note" tone="muted">{`You already have ${owned.join(', ')}. You can still buy the rest.`}</Text>
                  ) : null}
                </>
              ) : null}
            </Stack>
          </CardBody>
        </Card>
      </Stack>
      {ownsAll ? (
        <Card>
          <CardBody>
            <Stack gap="tight">
              <Heading level={2} variant="subtitle">
                You already have access
              </Heading>
              <Text tone="secondary">Everything in this offer is already yours.</Text>
              <div>
                <ButtonLink href={await offerLanding(getServiceRepo(), offer.productIds)}>Open it</ButtonLink>
              </div>
            </Stack>
          </CardBody>
        </Card>
      ) : payable ? (
        <CheckoutForm
          offer={{
            slug: offer.slug,
            title: offer.title,
            priceCents: offer.priceCents,
            currency: offer.currency,
            kind: offer.kind,
            billingInterval: offer.billingInterval,
            trialDays: offer.trialDays,
            installments: offer.installments,
            bump: offer.bump,
          }}
          clientId={clientId}
          locale={locale}
          buyerEmail={buyerEmail}
          couponField={couponField}
          linkCoupon={linkCoupon}
          applyCouponAction={applyCouponAction}
          startAction={startCheckoutAction}
          completeAction={completeCheckoutAction}
          activateAction={activateSubscriptionAction}
        />
      ) : (
        <Card>
          <CardBody>
            <Stack gap="tight">
              <Heading level={2} variant="subtitle">
                Checkout is not open yet
              </Heading>
              <Text tone="secondary">Payments are not set up for this site yet. Please check back soon.</Text>
            </Stack>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
