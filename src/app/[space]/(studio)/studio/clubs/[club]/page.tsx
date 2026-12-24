// Studio > Clubs > one club: details, meetings and private channel (in Discover), members, delete.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { studioClub } from '@/features/clubs/api/studio';
import { ClubEditor } from '@/features/clubs/components/StudioClubs';
import { studioClubMeetingHref } from '@/features/clubs/paths';
import { studioClubEvents } from '@/features/community/api/studioEvents';
import { MeetupEditor } from '@/features/community/components/MeetupEditor';
import { ClubChannelEditor } from '@/features/community/components/SpaceChannelEditor';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';

export const metadata: Metadata = { title: 'Club' };

export default async function StudioClubPage({ params }: PageProps<'/[space]/studio/clubs/[club]'>) {
  const { space, club } = await params;
  const viewer = await currentViewer(space);
  if (!viewer) notFound();
  const repo = getRepo();
  const [data, events] = await Promise.all([studioClub(repo, viewer, club), studioClubEvents(repo, viewer, club)]);
  if (!data || !events) notFound();
  return (
    <ClubEditor {...data} imageSrc={siteImageSrc} locale={viewer.space.locale}>
      <MeetupEditor
        noun="meeting"
        communityId={events.communityId}
        fixed={{ accessGroupId: events.groupId, channelId: events.channels[0]?.id ?? '' }}
        meetups={events.meetups}
        sessionHref={(meetup) => studioClubMeetingHref(club, meetup)}
      />
      <ClubChannelEditor channels={events.channels} />
    </ClubEditor>
  );
}
