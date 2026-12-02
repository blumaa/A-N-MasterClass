// Pure display helpers for coaching screens (en until the i18n layer takes over, G24).

export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

const pad = (n: number): string => String(n).padStart(2, '0');

/** Minutes after local midnight as HH:MM (1440 = 24:00, end of day). */
export const clockLabel = (minute: number): string => `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;

const DAY = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** A YYYY-MM-DD calendar date in words (read as UTC so it never moves a day). */
export const dayLabel = (date: string): string => DAY.format(new Date(`${date}T00:00:00Z`));

/** Minutes as words in the largest whole unit: 0 = None, 90 = 1 hour 30 minutes, 2880 = 2 days. */
export function durationLabel(minutes: number): string {
  const unit = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  if (minutes === 0) return 'None';
  if (minutes % 1440 === 0) return unit(minutes / 1440, 'day');
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? unit(h, 'hour') : '', m ? unit(m, 'minute') : ''].filter(Boolean).join(' ');
}

/** Preset choices plus a stored value that is not one of them, ascending. */
export const withCurrent = (presets: readonly number[], current: number): number[] =>
  presets.includes(current) ? [...presets] : [...presets, current].sort((a, b) => a - b);

export type CalendarSlot = { iso: string; time: string };
/** One open day. `date` = YYYY-MM-DD in the viewer zone. */
export type CalendarDay = { date: string; label: string; short: string; slots: CalendarSlot[] };
/** Month grid, Monday first; null = padding outside the month. */
export type CalendarMonth = { key: string; label: string; weeks: (string | null)[][] };
export type BookingCalendar = { days: CalendarDay[]; months: CalendarMonth[] };

const formats = new Map<string, Record<'date' | 'label' | 'short' | 'time', Intl.DateTimeFormat>>();
const formatsFor = (timeZone: string) => {
  let f = formats.get(timeZone);
  if (!f) {
    f = {
      date: new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone }),
      label: new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric', timeZone }),
      short: new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric', timeZone }),
      time: new Intl.DateTimeFormat('en', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }),
    };
    formats.set(timeZone, f);
  }
  return f;
};

const monthLabel = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const pad2 = (n: number) => String(n).padStart(2, '0');

function monthGrid(year: number, month: number): CalendarMonth {
  const first = new Date(Date.UTC(year, month, 1));
  const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array((first.getUTCDay() + 6) % 7).fill(null);
  for (let d = 1; d <= length; d++) cells.push(`${year}-${pad2(month + 1)}-${pad2(d)}`);
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  return { key: `${year}-${pad2(month + 1)}`, label: monthLabel.format(first), weeks };
}

/** Open slots (sorted) as days in the viewer zone + the month grids they span. Formatted on the
 *  server, so the client calendar renders the same text (no hydration mismatch). */
export function bookingCalendar(slots: readonly Date[], timeZone: string): BookingCalendar {
  const f = formatsFor(timeZone);
  const days: CalendarDay[] = [];
  for (const s of slots) {
    const date = f.date.format(s);
    const slot = { iso: s.toISOString(), time: f.time.format(s) };
    const last = days.at(-1);
    if (last?.date === date) last.slots.push(slot);
    else days.push({ date, label: f.label.format(s), short: f.short.format(s), slots: [slot] });
  }
  const first = days[0];
  const last = days.at(-1);
  if (!first || !last) return { days, months: [] };
  const months: CalendarMonth[] = [];
  let [y, m] = first.date.split('-').map(Number) as [number, number];
  const end = last.date.slice(0, 7);
  for (;;) {
    const month = monthGrid(y, m - 1);
    months.push(month);
    if (month.key >= end) break;
    [y, m] = m === 12 ? [y + 1, 1] : [y, m + 1];
  }
  return { days, months };
}
