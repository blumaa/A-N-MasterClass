// One club meeting: time, RSVP, video link while joinable, replay. Not joined: back to the club to join.
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { BackLink } from '@/components/ui/links';
import { Stack } from '@/components/ui/mds';
import { clubHref, clubMeetingHref } from '@/features/clubs/paths';
import { meetupItem } from '@/features/community/api/meetups';
import { MeetupDetail } from '@/features/community/components/Meetups';
import { meetupAction } from '@/features/community/eventsActions';
import { getRepo } from '@/lib/data/getRepo';
import { signInFor } from '@/lib/routes';
import { currentViewerZone } from '@/lib/time/currentViewerZone';
import { loadClub, meetingPlace } from '../../loadClub';

type Props = PageProps<'/[space]/clubs/[club]/meetings/[meetup]'>;

const load = cache(async (space: string, slug: string, key: string) => {
  const data = await loadClub(space, slug);
  const scope = data?.scope;
  return data && { ...data, item: scope ? await meetupItem(getRepo(), scope.viewer, scope.community, scope.access, key, new Date()) : null };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { space, club, meetup } = await params;
  const data = await load(space, club, meetup);
  return data?.item ? { title: data.item.title } : {};
}

export default async function ClubMeetingRoute({ params }: Props) {
  const { space, club: slug, meetup } = await params;
  const [data, viewerZone] = await Promise.all([load(space, slug, meetup), currentViewerZone()]);
  if (!data) notFound();
  if (!data.viewer.profile) redirect(signInFor(clubMeetingHref(slug, meetup)));
  if (!data.scope) redirect(clubHref(slug));
  if (!data.item) notFound();
  return (
    <Stack gap="loose">
      <BackLink href={clubHref(slug)}>{data.club.title}</BackLink>
      <MeetupDetail meetup={data.item} action={meetupAction} signedIn viewerZone={viewerZone} place={meetingPlace(slug)} />
    </Stack>
  );
}
