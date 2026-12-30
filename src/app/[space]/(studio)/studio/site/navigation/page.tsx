// Studio > Space page > Menu: header + footer links.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Stack } from '@/components/ui/mds';
import { studioSite } from '@/features/site/api/site';
import { NavEditor } from '@/features/site/components/NavEditor';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { SectionHead } from '../../SectionHead';

export const metadata: Metadata = { title: 'Menu' };

export default async function StudioNavPage({ params }: PageProps<'/[space]/studio/site/navigation'>) {
  const viewer = await currentViewer((await params).space);
  const site = viewer ? await studioSite(getRepo(), viewer) : null;
  if (!viewer || !site) notFound();
  return (
    <Stack gap="loose">
      <SectionHead section="Space page" viewer={viewer} />
      <NavEditor header={site.header} footer={site.footer} blogOn={site.blog.on} />
    </Stack>
  );
}
