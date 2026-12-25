// Page of a coaching product (G36): what it is and Buy; with access: balance, booking, sessions.
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { clientCoaching } from '@/features/coaching/api/booking';
import { calendarPortFor } from '@/features/coaching/api/googleCalendar';
import { ClientCoaching } from '@/features/coaching/components/ClientCoaching';
import { OfferPanel } from '@/features/platform/components/OfferPanel';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { googleClient } from '@/lib/google/server';
import { currentViewerZone } from '@/lib/time/currentViewerZone';
import { offerOf } from '@/app/[space]/offerOf';

type Props = PageProps<'/[space]/coaching/[program]'>;

async function load(params: Props['params']) {
  const { space, program } = await params;
  return loadBy(space, program);
}

// cache: generateMetadata and the page both load it (one set of queries per request).
const loadBy = cache(async (space: string, program: string) => {
  const viewer = await currentViewer(space);
  if (!viewer) return null;
  const repo = getRepo();
  const now = new Date();
  const data = await clientCoaching(repo, viewer, calendarPortFor(repo, googleClient()), program, now);
  return data ? { viewer, data, now } : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const loaded = await load(params);
  return loaded ? { title: loaded.data.product.title } : {};
}

export default async function CoachingPage({ params }: Props) {
  const loaded = await load(params);
  if (!loaded) notFound();
  const { viewer, data, now } = loaded;
  const viewerZone = (await currentViewerZone()) ?? data.settings.timeZone;
  const offer = data.hasAccess || data.isEditor ? undefined : (
    <OfferPanel offer={await offerOf(viewer, data.product.id, now)} gain="Your sessions show up here after you buy." />
  );
  return <ClientCoaching data={data} viewerZone={viewerZone} offer={offer} />;
}
