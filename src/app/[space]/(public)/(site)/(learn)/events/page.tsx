// Events > Meetups (G14, G30), while the viewer's access group has them on.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Stack } from '@/components/ui/mds';
import { meetupList } from '@/features/community/api/meetups';
import { MeetupList } from '@/features/community/components/Meetups';
import { SectionHead } from '@/features/community/components/SectionHead';
import { eventsHref } from '@/features/community/paths';
import { eventTabs } from '@/features/community/sections';
import { getRepo } from '@/lib/data/getRepo';
import { currentViewerZone } from '@/lib/time/currentViewerZone';
import { sectionShell } from '@/app/[space]/sectionShell';

export const metadata: Metadata = { title: 'Meetups' };

export default async function MeetupsRoute({ params }: PageProps<'/[space]/events'>) {
  const data = await sectionShell((await params).space);
  const [meetups, viewerZone] = await Promise.all([
    data && meetupList(getRepo(), data.viewer, data.shell.community, data.shell.access, new Date()),
    currentViewerZone(),
  ]);
  if (!data || !meetups) notFound();
  return (
    <Stack gap="loose">
      <SectionHead title="Events" tabs={eventTabs(data.shell.nav)} current={eventsHref} />
      <MeetupList meetups={meetups} viewerZone={viewerZone} />
    </Stack>
  );
}
