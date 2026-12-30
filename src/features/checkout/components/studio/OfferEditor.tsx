// Studio > Offers > one offer: publish and checkout link on top, settings, linked products, bump/upsell, delete.
import { PRODUCT_KIND_LABELS } from '@/lib/labels';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import { AppLink } from '@/components/ui/links';
import { Checkbox, Field, Heading, Input, Stack, Text, Textarea } from '@/components/ui/mds';
import type { StudioOfferDetail } from '../../api/offers';
import { checkoutPath, studioOffersHref } from '../../paths';
import { PriceFields } from './OfferFields';
import { PriceTypeFields } from './PriceTypeFields';
import { OfferLinks } from './OfferLinks';
import { OfferForm } from './StudioForms';
import styles from './Studio.module.css';

export function OfferEditor({ detail }: { detail: StudioOfferDetail }) {
  const { offer, items, products } = detail;
  const id = { offerId: offer.id };
  const linked = new Set(items.map((i) => i.productId));
  const published = offer.status === 'published';
  return (
    <Stack gap="loose">
      <PageHeader
        title={offer.title}
        crumbs={[{ label: 'Offers', href: studioOffersHref }]}
        badges={<PublishStatusBadge status={offer.status} />}
        description={
          published ? (
            <>
              Checkout link: <AppLink href={checkoutPath(offer.slug)}>{checkoutPath(offer.slug)}</AppLink>
            </>
          ) : (
            'Only staff see this offer. Publish it to sell it.'
          )
        }
        actions={
          published ? (
            <OfferForm fields={{ op: 'unpublish', ...id }} submit="Unpublish" done="Unpublished" />
          ) : (
            <OfferForm fields={{ op: 'publish', ...id }} submit="Publish" done="Published" variant="primary" />
          )
        }
      />

      <Stack gap="base">
        <Heading level={2} variant="subtitle">
          Settings
        </Heading>
        <OfferForm fields={{ op: 'update', ...id }} submit="Save">
          <Field label="Title">
            <Input name="title" required defaultValue={offer.title} />
          </Field>
          <Field label="Address" hint="Checkout page: /checkout/<address>">
            <Input name="slug" required defaultValue={offer.slug} />
          </Field>
          <PriceFields priceCents={offer.priceCents} currency={offer.currency} />
          <PriceTypeFields {...offer} />
          <Field label="Description" hint="Shown on the checkout page.">
            <Textarea name="description" rows={3} defaultValue={offer.description ?? ''} />
          </Field>
        </OfferForm>
      </Stack>

      <Stack gap="base">
        <Heading level={2} variant="subtitle">
          Products
        </Heading>
        <OfferForm fields={{ op: 'setProducts', ...id }} submit="Save products">
          <fieldset className={styles.products}>
            <legend>Buyers get access to</legend>
            {products.map((p) => (
              <div key={p.id} className={styles.product}>
                <Checkbox name="productId" value={p.id} defaultChecked={linked.has(p.id)} label={`${p.title} (${PRODUCT_KIND_LABELS[p.kind]})`} />
              </div>
            ))}
          </fieldset>
          <Text variant="note">This site&apos;s community comes free with any purchase.</Text>
        </OfferForm>
      </Stack>

      <OfferLinks detail={detail} />

      <div className={styles.actions}>
        <OfferForm fields={{ op: 'delete', ...id }} submit="Delete offer" variant="danger" confirm={{ title: `Delete “${offer.title}”?` }} />
      </div>
    </Stack>
  );
}
