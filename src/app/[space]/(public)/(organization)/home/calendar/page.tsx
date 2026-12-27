// Home, month calendar (G35). Times in the viewer's zone (UTC until known), named above the grid.
import type { Metadata } from 'next';
import { MonthCalendar } from '@/components/MonthCalendar/MonthCalendar';
import { Text } from '@/components/ui/mds';
import { localDate, monthGrid, monthParam, monthWindow, shiftMonth } from '@/lib/calendar/month';
import { getRepo } from '@/lib/data/getRepo';
import { formatTime } from '@/lib/format/date';
import { homeCalendarHref, homeMonthHref } from '@/lib/organizationPaths';
import { currentViewerZone } from '@/lib/time/currentViewerZone';
import { HomePage } from '../HomePage';
import { homeDates } from '../dates';
import { loadHome } from '../loadHome';

export const metadata: Metadata = { title: 'Home calendar' };

export default async function HomeCalendarRoute({ params, searchParams }: PageProps<'/[space]/home/calendar'>) {
  const [{ space }, { month }, zone] = await Promise.all([params, searchParams, currentViewerZone()]);
  const timeZone = zone ?? 'UTC';
  const key = monthParam(month, new Date(), timeZone);
  const { viewer, things, now } = await loadHome(space, homeMonthHref(key));
  const dates = await homeDates(getRepo(), viewer, things, monthWindow(key, timeZone), now);
  return (
    <HomePage current={homeCalendarHref}>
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
        prevHref={homeMonthHref(shiftMonth(key, -1))}
        nextHref={homeMonthHref(shiftMonth(key, 1))}
      />
    </HomePage>
  );
}
