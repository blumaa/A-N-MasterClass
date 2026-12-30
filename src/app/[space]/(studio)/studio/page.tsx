// Studio > Programs.
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { Stack } from '@/components/ui/mds';
import { studioPrograms } from '@/features/studio/api/curriculum';
import { NewProgram, ProgramList } from '@/features/studio/components/ProgramList';
import { isHubSpace } from '@/config/platform';
import { currentViewer } from '@/lib/auth/currentViewer';
import { siteViewers } from '@/lib/auth/siteViewers';
import { getRepo } from '@/lib/data/getRepo';
import { siteStudioNav } from './nav';

export const metadata: Metadata = { title: 'Studio' };

export default async function StudioHome({ params }: PageProps<'/[space]/studio'>) {
  const viewer = await currentViewer((await params).space);
  // A hub has no programs of its own.
  const programs = viewer && !isHubSpace(viewer.space) ? await studioPrograms(getRepo(), viewer) : null;
  if (!programs) {
    const first = viewer && siteStudioNav(await siteViewers(viewer))[0];
    if (first) redirect(first.href);
    notFound();
  }
  return (
    <Stack gap="loose">
      <PageHeader title="Programs" actions={<NewProgram />} />
      <ProgramList programs={programs} />
    </Stack>
  );
}
