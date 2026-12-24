// Month grids for calendars (booking picker, club dates). Dates are local calendar dates
// (YYYY-MM-DD), months are YYYY-MM keys. No zone math except monthWindow and localDate.
import { utcToZonedInput, zonedToUtc } from '@/lib/format/zoned';

/** Month grid, Monday first; null = padding outside the month. */
export type CalendarMonth = { key: string; label: string; weeks: (string | null)[][] };

/** Column heads, Monday first: [short, full]. */
export const WEEKDAYS = [
  ['Mon', 'Monday'],
  ['Tue', 'Tuesday'],
  ['Wed', 'Wednesday'],
  ['Thu', 'Thursday'],
  ['Fri', 'Friday'],
  ['Sat', 'Saturday'],
  ['Sun', 'Sunday'],
] as const;

const LABEL = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const KEY = /^(19|20|21)\d{2}-(0[1-9]|1[0-2])$/;

const firstOf = (key: string): Date => new Date(`${key}-01T00:00:00Z`);
const keyOf = (d: Date): string => d.toISOString().slice(0, 7);

/** Local calendar date of an instant in a zone. */
export const localDate = (d: Date, timeZone: string): string => utcToZonedInput(d, timeZone).slice(0, 10);

export const shiftMonth = (key: string, by: number): string => {
  const d = firstOf(key);
  return keyOf(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + by, 1)));
};

export function monthGrid(key: string): CalendarMonth {
  const first = firstOf(key);
  const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array((first.getUTCDay() + 6) % 7).fill(null);
  for (let d = 1; d <= length; d++) cells.push(`${key}-${String(d).padStart(2, '0')}`);
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  return { key, label: LABEL.format(first), weeks };
}

/** `?month=` value, or the month of `now` in the zone when missing or malformed. */
export const monthParam = (raw: string | string[] | undefined, now: Date, timeZone: string): string =>
  typeof raw === 'string' && KEY.test(raw) ? raw : localDate(now, timeZone).slice(0, 7);

/** Instants [from, to) of a month in a zone. */
export const monthWindow = (key: string, timeZone: string): { from: Date; to: Date } => ({
  from: zonedToUtc(`${key}-01T00:00`, timeZone)!,
  to: zonedToUtc(`${shiftMonth(key, 1)}-01T00:00`, timeZone)!,
});
