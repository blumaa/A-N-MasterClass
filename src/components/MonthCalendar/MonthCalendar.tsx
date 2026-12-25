// One month as a table with links on their dates. Server-rendered: the arrows are links.
// Phones show the time only; the title stays in the link's accessible name.
import { IconLink } from '@/components/ui/links';
import { SiteLink } from '@/components/ui/SiteLink';
import { VisuallyHidden } from '@/components/ui/mds';
import { WEEKDAYS, type CalendarMonth } from '@/lib/calendar/month';
import styles from './MonthCalendar.module.css';

/** `date` YYYY-MM-DD in the calendar's zone; items come soonest first. */
export type CalendarItem = { key: string; date: string; time: string; title: string; href: string };
type Props = {
  month: CalendarMonth;
  items: CalendarItem[];
  today: string;
  prevHref: string;
  nextHref: string;
  /** Makes every day a link (e.g. add something on it); `label` is read before the date. */
  day?: { label: string; href: (date: string) => string };
};

const FULL_DATE = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' });
const dayLabel = (label: string, date: string): string => `${label}, ${FULL_DATE.format(new Date(`${date}T00:00Z`))}`;

export function MonthCalendar({ month, items, today, prevHref, nextHref, day: dayLink }: Props) {
  const byDate = Map.groupBy(items, (i) => i.date);
  return (
    <div className={styles.calendar}>
      <div className={styles.bar}>
        <IconLink href={prevHref} icon="chevron-left" label="Previous month" keepScroll />
        <span className={styles.month} aria-live="polite">
          {month.label}
        </span>
        <IconLink href={nextHref} icon="chevron-right" label="Next month" keepScroll />
      </div>
      <table className={styles.grid} aria-label={month.label}>
        <thead>
          <tr>
            {WEEKDAYS.map(([short, full]) => (
              <th key={short} scope="col" abbr={full} className={styles.weekday}>
                {short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {month.weeks.map((week, i) => (
            <tr key={i}>
              {week.map((date, day) => (
                <td key={day} className={styles.cell} aria-current={date === today ? 'date' : undefined}>
                  {date && dayLink ? (
                    <SiteLink href={dayLink.href(date)} scroll={false} aria-label={dayLabel(dayLink.label, date)} className={styles.day}>
                      <span className={styles.number}>{Number(date.slice(8))}</span>
                    </SiteLink>
                  ) : date ? (
                    <span className={styles.number}>{Number(date.slice(8))}</span>
                  ) : null}
                  {(date ? (byDate.get(date) ?? []) : []).map((item) => (
                    <SiteLink key={item.key} href={item.href} className={styles.item}>
                      {item.time} <span className={styles.title}>{item.title}</span>
                    </SiteLink>
                  ))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {items.length === 0 ? <VisuallyHidden>No dates this month</VisuallyHidden> : null}
    </div>
  );
}
