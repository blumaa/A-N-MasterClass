// Studio > Clubs > one club > Meetings: month calendar. A day adds a meeting, a meeting opens to edit,
// both in a dialog named by the URL.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MonthCalendar } from '@/components/MonthCalendar/MonthCalendar';
import { ButtonLink } from '@/components/ui/links';
import { Inline, Stack, Text } from '@/components/ui/mds';
import { studioClubMonthHref } from '@/features/clubs/paths';
import { clubDialog } from '@/features/community/api/clubDialog';
import { clubDates } from '@/features/community/api/clubMeetings';
import { MeetingDialog } from '@/features/community/components/MeetingDialog';
import { localDate, shiftMonth } from '@/lib/calendar/month';
import { getRepo } from '@/lib/data/getRepo';
import { formatTime } from '@/lib/format/date';
import { currentViewerZone } from '@/lib/time/currentViewerZone';
import { loadStudioClub } from './loadStudioClub';

export const metadata: Metadata = { title: 'Club meetings' };

export default async function StudioClubPage({ params, searchParams }: PageProps<'/[space]/studio/clubs/[club]'>) {
  const [{ space, club: id }, query, viewerZone] = await Promise.all([params, searchParams, currentViewerZone()]);
  const { scope } = await loadStudioClub(space, id);
  const repo = getRepo();
  const now = new Date();
  const [dates, dialog, channels] = await Promise.all([
    clubDates(repo, scope, { month: query.month, viewerZone, now }),
    clubDialog(repo, scope, query, now),
    repo.channels(scope.community.id),
  ]);
  if (!dates) notFound();
  const { month, items, timeZone, today } = dates;
  const at = (open?: Parameters<typeof studioClubMonthHref>[2]) => studioClubMonthHref(id, month.key, open);
  return (
    <Stack gap="base">
      <Inline gap="base" wrap>
        <ButtonLink href={at({ add: today })} size="sm">
          New meeting
        </ButtonLink>
        <Text tone="muted">Or pick a day. Pick a meeting to change it.</Text>
      </Inline>
      <MonthCalendar
        month={month}
        items={items.map((m) => ({
          key: m.key,
          date: localDate(m.startsAt, timeZone),
          time: formatTime(m.startsAt, timeZone),
          title: m.title,
          href: at({ edit: m.key }),
        }))}
        today={today}
        prevHref={studioClubMonthHref(id, shiftMonth(month.key, -1))}
        nextHref={studioClubMonthHref(id, shiftMonth(month.key, 1))}
        day={{ label: 'Add meeting', href: (date) => at({ add: date }) }}
      />
      {dialog ? (
        <MeetingDialog
          dialog={dialog}
          timeZone={timeZone}
          target={{
            communityId: scope.community.id,
            accessGroupId: scope.groupId,
            channelId: channels.find((c) => c.accessGroupId === scope.groupId)?.id ?? '',
          }}
          closeHref={at()}
          seriesHref={(series) => at({ series })}
        />
      ) : null}
    </Stack>
  );
}
