// Studio > Offers: list + create (G13). Checkout link lives on each offer's page.
import { DialogButton } from '@/components/Dialog/DialogButton';
import { ListBrowser } from '@/components/ListBrowser/ListBrowser';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import { Field, Input } from '@/components/ui/mds';
import { formatMoney } from '@/lib/commerce/money';
import type { StudioOfferRow } from '../../api/offers';
import { studioOfferHref } from '../../paths';
import { PriceFields } from './OfferFields';
import { OfferForm } from './StudioForms';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function NewOffer() {
  return (
    <DialogButton label="New offer">
      <OfferForm fields={{ op: 'create' }} submit="Create offer">
        <Field label="Title" hint="Buyers see it on the checkout page.">
          <Input name="title" required />
        </Field>
        <PriceFields />
      </OfferForm>
    </DialogButton>
  );
}

export function OffersOverview({ offers, locale }: { offers: StudioOfferRow[]; locale: string }) {
  const rows = offers.map(({ offer, productCount, sold }) => ({
    href: studioOfferHref(offer.id),
    title: offer.title,
    description: [formatMoney(offer.priceCents, offer.currency, locale), plural(productCount, 'product'), `${sold} sold`].join(' · '),
    trailing: <PublishStatusBadge status={offer.status} />,
  }));
  const empty = { title: 'No offers yet', description: 'An offer sells one or more products for one price.' };
  return <ListBrowser label="Search your offers" sections={[{ value: 'offers', label: 'Offers', action: <NewOffer />, rows, empty }]} />;
}
