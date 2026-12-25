// The one Buy button of a program or coaching page (G36), for people who do not have it yet.
import { ButtonLink } from '@/components/ui/links';
import { EmptyState } from '@/components/ui/mds';
import type { CatalogItem } from '../api/catalog';
import { actionLabel } from './CatalogCards';

/** offer null: no published offer. gain: what buying gives, as a sentence. */
export function OfferPanel({ offer, gain }: { offer: CatalogItem | null; gain: string }) {
  return (
    <EmptyState
      title={offer ? offer.price : 'Not for sale right now'}
      description={offer ? gain : 'Ask the instructor for access.'}
      action={offer ? <ButtonLink href={offer.buyHref}>{actionLabel(offer)}</ButtonLink> : undefined}
    />
  );
}
