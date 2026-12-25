// Studio > Space page > Pages: pages, blog posts, legal checklist.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Stack } from '@/components/ui/mds';
import { studioSite } from '@/features/site/api/site';
import { SiteOverview } from '@/features/site/components/SiteOverview';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { SectionHead } from '../SectionHead';

export const metadata: Metadata = { title: 'Pages' };

export default async function StudioSitePage({ params }: PageProps<'/[space]/studio/site'>) {
  const viewer = await currentViewer((await params).space);
  const site = viewer ? await studioSite(getRepo(), viewer) : null;
  if (!viewer || !site) notFound();
  return (
    <Stack gap="loose">
      <SectionHead section="Space page" role={viewer.role} />
      <SiteOverview site={site} />
    </Stack>
  );
}
