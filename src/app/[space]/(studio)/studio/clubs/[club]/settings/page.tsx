// Studio > Clubs > one club > Settings: details, delete.
import type { Metadata } from 'next';
import { ClubSettings } from '@/features/clubs/components/StudioClubs';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
import { loadStudioClub } from '../loadStudioClub';

export const metadata: Metadata = { title: 'Club settings' };

export default async function StudioClubSettingsPage({ params }: PageProps<'/[space]/studio/clubs/[club]/settings'>) {
  const { space, club: id } = await params;
  const { club } = await loadStudioClub(space, id);
  return <ClubSettings club={club} imageSrc={siteImageSrc} />;
}
