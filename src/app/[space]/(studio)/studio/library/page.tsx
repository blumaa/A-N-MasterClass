// Studio > Content library (G35): every resource, step and lesson of the space.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { Stack } from '@/components/ui/mds';
import { contentLibrary } from '@/features/studio/api/library';
import { LibraryBrowser } from '@/features/studio/components/LibraryBrowser';
import { NewContent } from '@/features/studio/components/NewContent';
import { LIBRARY_KINDS } from '@/features/studio/contentKinds';
import { currentViewer } from '@/lib/auth/currentViewer';
import { contentFilterOf } from '@/lib/content/search';
import { getRepo } from '@/lib/data/getRepo';

export const metadata: Metadata = { title: 'Content library' };

export default async function StudioLibraryPage({ params, searchParams }: PageProps<'/[space]/studio/library'>) {
  const [{ space }, query] = await Promise.all([params, searchParams]);
  const filter = contentFilterOf(query, LIBRARY_KINDS);
  const viewer = await currentViewer(space);
  const library = viewer && (await contentLibrary(getRepo(), viewer, filter));
  if (!library) notFound();
  return (
    <Stack gap="loose">
      <PageHeader title="Content library" description="Everything you make lives here. Use it in as many programs as you like." actions={<NewContent />} />
      <LibraryBrowser library={library} filter={filter} />
    </Stack>
  );
}
