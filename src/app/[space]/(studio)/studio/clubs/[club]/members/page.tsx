// Studio > Clubs > one club > Members.
import type { Metadata } from 'next';
import { ClubMembers } from '@/features/clubs/components/StudioClubs';
import { loadStudioClub } from '../loadStudioClub';

export const metadata: Metadata = { title: 'Club members' };

export default async function StudioClubMembersPage({ params }: PageProps<'/[space]/studio/clubs/[club]/members'>) {
  const { space, club: id } = await params;
  const { club, members, viewer } = await loadStudioClub(space, id);
  return <ClubMembers clubId={club.id} members={members} locale={viewer.space.locale} />;
}
