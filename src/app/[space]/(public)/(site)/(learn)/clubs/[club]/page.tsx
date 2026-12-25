// One club (G32): join/leave or buy (G44), its Discover channel, meetings as month calendar and list, a member's email choices.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { offerOf } from '@/app/[space]/offerOf';
import { MonthCalendar } from '@/components/MonthCalendar/MonthCalendar';
import { Stack, Text } from '@/components/ui/mds';
import { ClubEmailSettings, ClubHead } from '@/features/clubs/components/MemberClubs';
import { clubHref, clubMonthHref } from '@/features/clubs/paths';
import { clubChannelPath, clubDates } from '@/features/community/api/clubMeetings';
import { MeetupList } from '@/features/community/components/Meetups';
import { OfferPanel } from '@/features/platform/components/OfferPanel';
import { platformJoinFor, platformOpenHref } from '@/lib/platformPaths';
import { openCommunityAt } from '@/lib/routes';
import { localDate, shiftMonth } from '@/lib/calendar/month';
import { getRepo } from '@/lib/data/getRepo';
import { formatTime } from '@/lib/format/date';
import { currentViewerZone } from '@/lib/time/currentViewerZone';
import { loadClub, meetingPlace } from './loadClub';

type Props = PageProps<'/[space]/clubs/[club]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { space, club } = await params;
  const data = await loadClub(space, club);
  return data ? { title: data.club.title, description: data.club.subtitle ?? undefined } : {};
}

export default async function ClubRoute({ params, searchParams }: Props) {
  const { space, club: slug } = await params;
  const [data, { month }, viewerZone] = await Promise.all([loadClub(space, slug), searchParams, currentViewerZone()]);
  if (!data) notFound();
  const { viewer, club, joined, emails, scope } = data;
  const repo = getRepo();
  const now = new Date();
  const [dates, channel, offer] = await Promise.all([
    scope ? clubDates(repo, scope, { month, viewerZone, now }) : null,
    scope ? clubChannelPath(repo, scope) : null,
    offerOf(viewer, club.id, now),
  ]);
  // Free to join = the club page itself is where one joins.
  const toBuy = offer && offer.buyHref !== offer.pageHref ? offer : null;
  const place = meetingPlace(slug);
  // New account on the platform host, then back to this club signed in.
  const joinHref = openCommunityAt(platformJoinFor(platformOpenHref(viewer.space.slug, clubHref(slug))));
  return (
    <Stack gap="loose">
      <ClubHead
        club={club}
        joined={joined}
        signedIn={viewer.profile !== null}
        paid={toBuy !== null}
        joinHref={joinHref}
        channelHref={channel && openCommunityAt(channel)}
      />
      {toBuy ? <OfferPanel offer={toBuy} gain="Opens the club's meetings and its group." /> : null}
      {dates ? (
        <>
          <MonthCalendar
            month={dates.month}
            items={dates.items.map((m) => ({
              key: m.key,
              date: localDate(m.startsAt, dates.timeZone),
              time: formatTime(m.startsAt, dates.timeZone),
              title: m.title,
              href: place.href(m.key),
            }))}
            today={dates.today}
            prevHref={clubMonthHref(slug, shiftMonth(dates.month.key, -1))}
            nextHref={clubMonthHref(slug, shiftMonth(dates.month.key, 1))}
          />
          <MeetupList meetups={dates.list} viewerZone={viewerZone} place={place} />
        </>
      ) : toBuy ? null : (
        <Text tone="muted">Join to see meeting dates and video links.</Text>
      )}
      {emails ? <ClubEmailSettings clubId={club.id} emails={emails} /> : null}
    </Stack>
  );
}
