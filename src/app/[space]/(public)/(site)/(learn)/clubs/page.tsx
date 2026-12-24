// Clubs of the space (G32): anyone sees the published ones.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Heading, Stack } from '@/components/ui/mds';
import { clubCards } from '@/features/clubs/api/member';
import { ClubCards } from '@/features/clubs/components/MemberClubs';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';

export const metadata: Metadata = { title: 'Clubs' };

export default async function ClubsRoute({ params }: PageProps<'/[space]/clubs'>) {
  const viewer = await currentViewer((await params).space);
  if (!viewer) notFound();
  const clubs = await clubCards(getRepo(), viewer);
  return (
    <Stack gap="loose">
      <Heading level={1} variant="title">
        Clubs
      </Heading>
      <ClubCards clubs={clubs} imageSrc={siteImageSrc} />
    </Stack>
  );
}
