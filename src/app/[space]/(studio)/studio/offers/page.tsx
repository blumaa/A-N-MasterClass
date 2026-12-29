// Studio > Sales > Offers.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Stack } from '@/components/ui/mds';
import { studioOffers } from '@/features/checkout/api/offers';
import { NewOffer, OffersOverview } from '@/features/checkout/components/studio/OffersOverview';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { SectionHead } from '../SectionHead';

export const metadata: Metadata = { title: 'Offers' };

export default async function StudioOffersPage({ params }: PageProps<'/[space]/studio/offers'>) {
  const viewer = await currentViewer((await params).space);
  const offers = viewer ? await studioOffers(getRepo(), viewer) : null;
  if (!viewer || !offers) notFound();
  return (
    <Stack gap="loose">
      <SectionHead section="Sales" viewer={viewer} action={<NewOffer />} />
      <OffersOverview offers={offers} locale={viewer.space.locale} />
    </Stack>
  );
}
