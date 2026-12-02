'use client';
// Weekly hours, Calendly style: one row per day (Monday first) with an on/off switch and its
// time ranges. Saves the whole week at once (op saveWeek: weekday/start/end rows in minutes).
import { useState } from 'react';
import { Button, Icon, Select, Switch, Text } from '@/components/ui/mds';
import type { AvailabilityRule } from '@/lib/data/types';
import { clockLabel, WEEKDAY_NAMES, withCurrent } from '../display';
import { nextRange, weekOf, weekProblem, WEEK_ORDER, type Range, type WeekDay } from '../week';
import { CoachingForm } from './forms';
import styles from './studio.module.css';

type Props = { rules: readonly AvailabilityRule[]; defaultHours: boolean; timeZone: string };

const STEP = 15;
const STARTS = Array.from({ length: 1440 / STEP }, (_, i) => i * STEP);
const ENDS = STARTS.map((m) => m + STEP);
const NINE_TO_FIVE: Range = { start: 9 * 60, end: 17 * 60 };

const initialWeek = (rules: Props['rules'], defaultHours: boolean): WeekDay[] =>
  defaultHours ? WEEK_ORDER.map((weekday) => ({ weekday, ranges: weekday >= 1 && weekday <= 5 ? [NINE_TO_FIVE] : [] })) : weekOf(rules);

function TimeSelect({ label, name, value, options, onChange }: { label: string; name: string; value: number; options: number[]; onChange: (v: number) => void }) {
  return (
    <Select aria-label={label} name={name} value={value} onChange={(e) => onChange(Number(e.target.value))} size="sm">
      {withCurrent(options, value).map((m) => (
        <option key={m} value={m}>
          {clockLabel(m)}
        </option>
      ))}
    </Select>
  );
}

export function WeekEditor({ rules, defaultHours, timeZone }: Props) {
  const [week, setWeek] = useState(() => initialWeek(rules, defaultHours));
  const setRanges = (weekday: number, ranges: Range[]) => setWeek((w) => w.map((d) => (d.weekday === weekday ? { ...d, ranges } : d)));
  const problem = weekProblem(week.flatMap((d) => d.ranges.map((r) => ({ weekday: d.weekday, startMinute: r.start, endMinute: r.end }))));
  return (
    <CoachingForm fields={{ op: 'saveWeek' }} submit="Save hours" done="Hours saved">
      <Text tone="muted">
        {defaultHours ? `Clients see these default hours until you save your own. Times in ${timeZone}.` : `Times in ${timeZone}.`}
      </Text>
      <ul aria-label="Weekly hours" className={styles.week}>
        {week.map(({ weekday, ranges }) => {
          const day = WEEKDAY_NAMES[weekday]!;
          const next = nextRange(ranges);
          return (
            <li key={weekday} className={styles.day}>
              <div className={styles.dayName}>
                <Switch aria-label={day} checked={ranges.length > 0} onChange={(e) => setRanges(weekday, e.target.checked ? [NINE_TO_FIVE] : [])} />
                <span aria-hidden="true">{day}</span>
              </div>
              <div className={styles.ranges}>
                {ranges.length === 0 ? <Text tone="muted">Unavailable</Text> : null}
                {ranges.map((r, i) => {
                  const n = i === 0 ? '' : ` (${i + 1})`;
                  const set = (patch: Partial<Range>) => setRanges(weekday, ranges.map((x, j) => (j === i ? { ...x, ...patch } : x)));
                  return (
                    <div key={i} className={styles.range}>
                      <input type="hidden" name="weekday" value={weekday} />
                      <TimeSelect label={`${day} starts${n}`} name="start" value={r.start} options={STARTS} onChange={(start) => set({ start })} />
                      <span aria-hidden="true">–</span>
                      <TimeSelect label={`${day} ends${n}`} name="end" value={r.end} options={ENDS} onChange={(end) => set({ end })} />
                      <Button
                        variant="ghost"
                        size="sm"
                        iconOnly
                        aria-label={`Remove ${day} ${clockLabel(r.start)} – ${clockLabel(r.end)}`}
                        onClick={() => setRanges(weekday, ranges.filter((_, j) => j !== i))}
                      >
                        <Icon name="close" />
                      </Button>
                    </div>
                  );
                })}
              </div>
              <Button
                variant="ghost"
                size="sm"
                iconOnly
                aria-label={`Add hours on ${day}`}
                disabled={next === null}
                onClick={() => next && setRanges(weekday, [...ranges, next])}
              >
                <Icon name="plus" />
              </Button>
            </li>
          );
        })}
      </ul>
      {problem ? (
        <Text role="alert" tone="danger">
          {problem}
        </Text>
      ) : null}
    </CoachingForm>
  );
}
