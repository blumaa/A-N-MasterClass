// Listener page of a podcast product: episodes, player, private feed URL.
import { cache } from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { clientPodcast } from '@/features/podcasts/api/listen';
import { ClientPodcast } from '@/features/podcasts/components/ClientPodcast';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { headersOrigin } from '@/lib/tenancy/origin';

type Props = PageProps<'/[space]/podcasts/[slug]'>;

async function load(params: Props['params']) {
  const { space, slug } = await params;
  return loadBy(space, slug);
}

// cache: generateMetadata and the page both load it (one set of queries per request).
const loadBy = cache(async (space: string, slug: string) => {
  const h = await headers();
  const viewer = await currentViewer(space);
  if (!viewer) return null;
  const origin = headersOrigin(h);
  return clientPodcast(getRepo(), viewer, slug, origin, new Date());
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(params);
  return data ? { title: data.product.title } : {};
}

export default async function PodcastPage({ params }: Props) {
  const data = await load(params);
  if (!data) notFound();
  return <ClientPodcast data={data} />;
}
