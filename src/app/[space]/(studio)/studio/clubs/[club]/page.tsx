// Studio > Clubs > one club: details, members, delete.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { studioClub } from '@/features/clubs/api/studio';
import { ClubEditor } from '@/features/clubs/components/StudioClubs';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';

export const metadata: Metadata = { title: 'Club' };

export default async function StudioClubPage({ params }: PageProps<'/[space]/studio/clubs/[club]'>) {
  const { space, club } = await params;
  const viewer = await currentViewer(space);
  const data = viewer ? await studioClub(getRepo(), viewer, club) : null;
  if (!viewer || !data) notFound();
  return <ClubEditor {...data} imageSrc={siteImageSrc} locale={viewer.space.locale} />;
}
