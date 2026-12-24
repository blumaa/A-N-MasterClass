// My activity, month calendar (G33). Times in the viewer's zone (UTC until known), named above the grid.
import type { Metadata } from 'next';
import { MonthCalendar } from '@/components/MonthCalendar/MonthCalendar';
import { Text } from '@/components/ui/mds';
import { localDate, monthGrid, monthParam, monthWindow, shiftMonth } from '@/lib/calendar/month';
import { getRepo } from '@/lib/data/getRepo';
import { formatTime } from '@/lib/format/date';
import { platformActivityCalendarHref, platformActivityMonthHref } from '@/lib/platformPaths';
import { currentViewerZone } from '@/lib/time/currentViewerZone';
import { ActivityPage } from '../ActivityPage';
import { activityDates } from '../dates';
import { loadActivity } from '../loadActivity';

export const metadata: Metadata = { title: 'My activity calendar' };

export default async function ActivityCalendarRoute({ searchParams }: PageProps<'/platform/activity/calendar'>) {
  const [{ month }, zone] = await Promise.all([searchParams, currentViewerZone()]);
  const timeZone = zone ?? 'UTC';
  const key = monthParam(month, new Date(), timeZone);
  const { viewer, profileId, things, now } = await loadActivity(platformActivityMonthHref(key));
  const dates = await activityDates(getRepo(), viewer, things, monthWindow(key, timeZone), now);
  return (
    <ActivityPage profileId={profileId} current={platformActivityCalendarHref}>
      <Text variant="note" tone="muted">{`Club meetings and coaching sessions. Times in ${timeZone}.`}</Text>
      <MonthCalendar
        month={monthGrid(key)}
        items={dates.map((d) => ({
          key: d.key,
          date: localDate(d.startsAt, timeZone),
          time: formatTime(d.startsAt, timeZone),
          title: `${d.title} (${d.of})`,
          href: d.href,
        }))}
        today={localDate(now, timeZone)}
        prevHref={platformActivityMonthHref(shiftMonth(key, -1))}
        nextHref={platformActivityMonthHref(shiftMonth(key, 1))}
      />
    </ActivityPage>
  );
}
