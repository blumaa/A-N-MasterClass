// One meetup: time in the member's zone (its own zone as secondary), RSVP, join link while
// joinable, replay afterwards.
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { meetupItem } from '@/features/community/api/meetups';
import { MeetupDetail } from '@/features/community/components/Meetups';
import { meetupAction } from '@/features/community/eventsActions';
import { getRepo } from '@/lib/data/getRepo';
import { currentViewerZone } from '@/lib/time/currentViewerZone';
import { sectionShell } from '@/app/[space]/sectionShell';

type Props = PageProps<'/[space]/events/meetups/[meetup]'>;

// cache: generateMetadata and the page both load it (one set of queries per request).
const load = cache(async (space: string, meetup: string) => {
  const data = await sectionShell(space);
  const item = data && (await meetupItem(getRepo(), data.viewer, data.shell.community, data.shell.access, meetup, new Date()));
  return data && item ? { viewer: data.viewer, item } : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { space, meetup } = await params;
  const data = await load(space, meetup);
  return data ? { title: data.item.title } : {};
}

export default async function MeetupRoute({ params }: Props) {
  const { space, meetup } = await params;
  const [data, viewerZone] = await Promise.all([load(space, meetup), currentViewerZone()]);
  if (!data) notFound();
  return <MeetupDetail meetup={data.item} action={meetupAction} signedIn={data.viewer.profile !== null} viewerZone={viewerZone} />;
}
