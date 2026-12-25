// Home, month calendar (G35). Times in the viewer's zone (UTC until known), named above the grid.
import type { Metadata } from 'next';
import { MonthCalendar } from '@/components/MonthCalendar/MonthCalendar';
import { Text } from '@/components/ui/mds';
import { localDate, monthGrid, monthParam, monthWindow, shiftMonth } from '@/lib/calendar/month';
import { getRepo } from '@/lib/data/getRepo';
import { formatTime } from '@/lib/format/date';
import { platformHomeCalendarHref, platformHomeMonthHref } from '@/lib/platformPaths';
import { currentViewerZone } from '@/lib/time/currentViewerZone';
import { HomePage } from '../HomePage';
import { homeDates } from '../dates';
import { loadHome } from '../loadHome';

export const metadata: Metadata = { title: 'Home calendar' };

export default async function HomeCalendarRoute({ searchParams }: PageProps<'/platform/home/calendar'>) {
  const [{ month }, zone] = await Promise.all([searchParams, currentViewerZone()]);
  const timeZone = zone ?? 'UTC';
  const key = monthParam(month, new Date(), timeZone);
  const { viewer, profileId, things, now } = await loadHome(platformHomeMonthHref(key));
  const dates = await homeDates(getRepo(), viewer, things, monthWindow(key, timeZone), now);
  return (
    <HomePage profileId={profileId} current={platformHomeCalendarHref}>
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
        prevHref={platformHomeMonthHref(shiftMonth(key, -1))}
        nextHref={platformHomeMonthHref(shiftMonth(key, 1))}
      />
    </HomePage>
  );
}
