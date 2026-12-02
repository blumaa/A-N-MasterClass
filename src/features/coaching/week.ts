// Weekly hours editor model (Calendly-style rows): Monday first, ranges in minutes after local
// midnight in the coach's zone. Pure, shared by the editor and the form parser.
import { WEEKDAY_NAMES } from './display';

export type Range = { start: number; end: number };
export type WeekDay = { weekday: number; ranges: Range[] };
type Rule = { weekday: number; startMinute: number; endMinute: number };

/** Monday first, like the coach's working week (Kajabi, Calendly). */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;
const DAY_END = 1440;
const STEP = 15;

export const weekOf = (rules: readonly Rule[]): WeekDay[] =>
  WEEK_ORDER.map((weekday) => ({
    weekday,
    ranges: rules
      .filter((r) => r.weekday === weekday)
      .map((r) => ({ start: r.startMinute, end: r.endMinute }))
      .sort((a, b) => a.start - b.start),
  }));

/** Range "Add hours" appends: 9 to 5 on an empty day, else one hour starting an hour after the
 *  last one, clipped to midnight. Null when the day has no room left. */
export function nextRange(ranges: readonly Range[]): Range | null {
  const last = ranges.at(-1);
  if (!last) return { start: 9 * 60, end: 17 * 60 };
  const start = Math.max(Math.min(last.end + 60, DAY_END - 3 * STEP), last.end + STEP);
  return start < DAY_END ? { start, end: Math.min(start + 60, DAY_END) } : null;
}

/** First problem in a week of rules (user-facing), or null. */
export function weekProblem(rules: readonly Rule[]): string | null {
  for (const day of weekOf(rules)) {
    const name = WEEKDAY_NAMES[day.weekday];
    if (day.ranges.some((r) => r.end <= r.start)) return `${name}: end must be after start.`;
    if (day.ranges.some((r, i) => i > 0 && r.start < day.ranges[i - 1]!.end)) return `${name}: times overlap.`;
  }
  return null;
}
