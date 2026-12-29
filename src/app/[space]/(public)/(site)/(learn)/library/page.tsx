// Member library of the space (G39).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { Stack } from '@/components/ui/mds';
import { memberLibrary } from '@/features/library/api/memberLibrary';
import { LibraryClosed, MemberLibraryView } from '@/features/library/components/MemberLibraryView';
import { currentViewer } from '@/lib/auth/currentViewer';
import { contentFilterOf } from '@/lib/content/search';
import { getRepo } from '@/lib/data/getRepo';
import { RESOURCE_KINDS } from '@/lib/data/types';

export const metadata: Metadata = { title: 'Library' };

export default async function LibraryPage({ params, searchParams }: PageProps<'/[space]/library'>) {
  const [{ space }, query] = await Promise.all([params, searchParams]);
  const viewer = await currentViewer(space);
  if (!viewer) notFound();
  const filter = contentFilterOf(query, RESOURCE_KINDS);
  const library = await memberLibrary(getRepo(), viewer, filter, new Date());
  if (library.state === 'off') notFound();
  return (
    <Stack gap="loose">
      <PageHeader title="Library" />
      {library.state === 'open' ? (
        <MemberLibraryView library={library} filter={filter} />
      ) : (
        <LibraryClosed spaceName={viewer.space.name} signedIn={viewer.profile !== null} />
      )}
    </Stack>
  );
}
