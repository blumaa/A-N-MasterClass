// Studio > Sales > Offers: list on the left, the open offer on the right (G61).
import { notFound } from 'next/navigation';
import { ListArea } from '@/components/ListDetail/ListArea';
import { studioOffers } from '@/features/checkout/api/offers';
import { OffersOverview } from '@/features/checkout/components/studio/OffersOverview';
import { studioOffersHref } from '@/features/checkout/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { SectionHead } from '../SectionHead';

export default async function StudioOffersLayout({ params, children }: LayoutProps<'/[space]/studio/offers'>) {
  const viewer = await currentViewer((await params).space);
  const offers = viewer ? await studioOffers(getRepo(), viewer) : null;
  if (!viewer || !offers) notFound();
  return (
    <ListArea
      head={<SectionHead section="Sales" viewer={viewer} />}
      label="Open offer"
      back={{ href: studioOffersHref, name: 'Offers' }}
      empty={offers.length === 0}
      list={<OffersOverview offers={offers} locale={viewer.space.locale} />}
    >
      {children}
    </ListArea>
  );
}
