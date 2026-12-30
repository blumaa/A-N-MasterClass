// Studio > Clubs: list + create.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { Stack } from '@/components/ui/mds';
import { studioClubs } from '@/features/clubs/api/studio';
import { ClubList, NewClub } from '@/features/clubs/components/StudioClubs';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

export const metadata: Metadata = { title: 'Clubs' };

export default async function StudioClubsPage({ params }: PageProps<'/[space]/studio/clubs'>) {
  const viewer = await currentViewer((await params).space);
  const clubs = viewer ? await studioClubs(getRepo(), viewer) : null;
  if (!clubs) notFound();
  return (
    <Stack gap="loose">
      <PageHeader title="Clubs" actions={<NewClub />} />
      <ClubList clubs={clubs} />
    </Stack>
  );
}
