// Studio > Clubs > one club > one meeting: its dates with edit and cancel per scope.
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { BackLink } from '@/components/ui/links';
import { Heading, Stack } from '@/components/ui/mds';
import { studioClubHref } from '@/features/clubs/paths';
import { studioClubEvents, studioMeetup } from '@/features/community/api/studioEvents';
import { MeetupSessions } from '@/features/community/components/MeetupSessions';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

export const metadata: Metadata = { title: 'Club meeting' };

export default async function StudioClubMeetingPage({ params }: PageProps<'/[space]/studio/clubs/[club]/meetings/[meetup]'>) {
  const { space, club, meetup } = await params;
  const viewer = await currentViewer(space);
  if (!viewer) notFound();
  const repo = getRepo();
  const [events, view] = await Promise.all([studioClubEvents(repo, viewer, club), studioMeetup(repo, viewer, meetup, new Date())]);
  // Gone (e.g. all dates just cancelled) or not of this club: back to the club, which checks access.
  if (!events || !view || view.meetup.accessGroupId !== events.groupId) redirect(studioClubHref(club));
  return (
    <Stack gap="loose">
      <Stack gap="tight">
        <BackLink href={studioClubHref(club)}>club</BackLink>
        <Heading level={1} variant="title">
          {view.meetup.title}
        </Heading>
      </Stack>
      <MeetupSessions meetup={view.meetup} past={view.past} upcoming={view.upcoming} />
    </Stack>
  );
}
