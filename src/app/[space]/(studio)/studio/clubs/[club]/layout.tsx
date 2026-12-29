// Studio > Clubs > one club: head and tabs (Meetings, Members, Email, Settings) over each page.
import { Stack } from '@/components/ui/mds';
import { ClubHead } from '@/features/clubs/components/StudioClubs';
import { clubChannelPath } from '@/features/community/api/clubMeetings';
import { getRepo } from '@/lib/data/getRepo';
import { openCommunityAt } from '@/lib/routes';
import { loadStudioClub } from './loadStudioClub';

export default async function StudioClubLayout({ params, children }: LayoutProps<'/[space]/studio/clubs/[club]'>) {
  const { space, club: id } = await params;
  const { club, scope } = await loadStudioClub(space, id);
  const channel = await clubChannelPath(getRepo(), scope);
  return (
    <Stack gap="loose">
      <ClubHead club={club} channelHref={channel && openCommunityAt(channel)} />
      {children}
    </Stack>
  );
}
