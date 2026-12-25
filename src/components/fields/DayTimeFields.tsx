'use client';
// One day with a start and an end time (readDayTimes in lib/forms/commands reads them). Moving the
// start moves the end along; an end before the start is on the next day.
import { useState } from 'react';
import { Field, Input } from '@/components/ui/mds';
import styles from './DayTimeFields.module.css';

const DAY = 1440;
const minutes = (clock: string): number => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3, 5));
const clock = (total: number): string => {
  const m = ((total % DAY) + DAY) % DAY;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** `date` YYYY-MM-DD, `start` / `end` HH:mm, all in the form's time zone. */
type Props = { date: string; start: string; end: string };

export function DayTimeFields({ date, ...initial }: Props) {
  const [{ start, end }, setTimes] = useState(initial);
  const moveStart = (next: string) => setTimes({ start: next, end: next && start && end ? clock(minutes(end) + minutes(next) - minutes(start)) : end });
  return (
    <div className={styles.row}>
      <Field label="Date">
        <Input type="date" name="date" required defaultValue={date} />
      </Field>
      <Field label="Starts">
        <Input type="time" name="startTime" required value={start} onChange={(e) => moveStart(e.target.value)} />
      </Field>
      <Field label="Ends" hint={start && end && end < start ? 'Ends the next day.' : undefined}>
        <Input type="time" name="endTime" required value={end} onChange={(e) => setTimes({ start, end: e.target.value })} />
      </Field>
    </div>
  );
}
