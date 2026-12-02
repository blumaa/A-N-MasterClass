'use client';
// Booking picker (Kajabi Scheduler / Calendly): month calendar of open days, then that day's
// times, then a confirm step that posts the UTC instant as `slot`. Days and times come from the
// server (bookingCalendar) in the viewer's zone; this only holds the choice.
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button, Heading, Icon, Stack, Text } from '@/components/ui/mds';
import type { BookingCalendar, CalendarDay, CalendarSlot } from '../display';
import { BookingForm } from './forms';
import styles from './picker.module.css';

type Props = {
  calendar: BookingCalendar;
  /** Viewer zone the calendar is in; coachZone shows as a hint when it differs. */
  timeZone: string;
  coachZone: string;
  minutes: number;
  fields: Record<string, string>;
  submit: string;
  done?: string;
  /** Extra inputs in the confirm step (the agenda). */
  children?: ReactNode;
};

const WEEKDAYS = [
  ['Mon', 'Monday'],
  ['Tue', 'Tuesday'],
  ['Wed', 'Wednesday'],
  ['Thu', 'Thursday'],
  ['Fri', 'Friday'],
  ['Sat', 'Saturday'],
  ['Sun', 'Sunday'],
] as const;
const dayLabel = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
const utc = (date: string) => new Date(`${date}T00:00:00Z`);
const shift = (date: string, days: number) => new Date(utc(date).getTime() + days * 86_400_000).toISOString().slice(0, 10);
const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

function ariaLabel(date: string, day: CalendarDay | undefined): string {
  const n = day?.slots.length ?? 0;
  return `${dayLabel.format(utc(date))}, ${n === 0 ? 'no open times' : n === 1 ? '1 open time' : `${n} open times`}`;
}

function endTime(slot: CalendarSlot, minutes: number, timeZone: string): string {
  const end = new Date(new Date(slot.iso).getTime() + minutes * 60_000);
  return new Intl.DateTimeFormat('en', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }).format(end);
}

export function SlotPicker({ calendar, timeZone, coachZone, minutes, fields, submit, done, children }: Props) {
  const { days, months } = calendar;
  const byDate = new Map(days.map((d) => [d.date, d]));
  const first = days[0]!.date;
  const [selected, setSelected] = useState(first);
  const [focused, setFocused] = useState(first);
  const [slot, setSlot] = useState<CalendarSlot | null>(null);
  const moved = useRef(false);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const confirm = useRef<HTMLElement>(null);
  const id = useId();
  const monthIndex = Math.max(0, months.findIndex((m) => m.key === focused.slice(0, 7)));
  const month = months[monthIndex]!;
  const day = byDate.get(selected);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    buttons.current.get(focused)?.focus();
  }, [focused]);
  useEffect(() => {
    if (slot) confirm.current?.focus();
  }, [slot]);

  const goMonth = (index: number) => {
    const key = months[index]!.key;
    const open = days.find((d) => d.date.startsWith(key));
    const target = open?.date ?? `${key}-01`;
    if (open) setSelected(open.date);
    setFocused(target < first ? first : target);
  };
  const onKey = (event: KeyboardEvent, date: string) => {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const next = shift(date, step);
    if (next < `${months[0]!.key}-01` || next.slice(0, 7) > months.at(-1)!.key) return;
    moved.current = true;
    setFocused(next);
  };
  const pick = (date: string) => {
    setFocused(date);
    if (byDate.has(date)) setSelected(date);
  };

  const hint = timeZone === coachZone ? null : `Times in your time zone (${timeZone}). The coach works in ${coachZone}.`;

  if (slot && day) {
    return (
      <section ref={confirm} tabIndex={-1} aria-labelledby={`${id}-confirm`} className={styles.confirm}>
        <Stack gap="base">
          <Heading level={3} variant="subtitle" id={`${id}-confirm`}>
            Confirm your session
          </Heading>
          <Text>{`${day.label} · ${slot.time} – ${endTime(slot, minutes, timeZone)}`}</Text>
          {hint ? <Text tone="muted">{hint}</Text> : null}
          <div>
            <Button variant="ghost" size="sm" onClick={() => setSlot(null)}>
              Change time
            </Button>
          </div>
          <BookingForm fields={{ ...fields, slot: slot.iso }} submit={submit} done={done}>
            {children}
          </BookingForm>
        </Stack>
      </section>
    );
  }

  return (
    <Stack gap="base">
      {hint ? <Text tone="muted">{hint}</Text> : null}
      <div className={styles.picker}>
        <div className={styles.calendar}>
          <div className={styles.monthBar}>
            <Button variant="ghost" size="sm" iconOnly aria-label="Previous month" disabled={monthIndex === 0} onClick={() => goMonth(monthIndex - 1)}>
              <Icon name="chevron-left" />
            </Button>
            <span className={styles.month} aria-live="polite">
              {month.label}
            </span>
            <Button variant="ghost" size="sm" iconOnly aria-label="Next month" disabled={monthIndex === months.length - 1} onClick={() => goMonth(monthIndex + 1)}>
              <Icon name="chevron-right" />
            </Button>
          </div>
          <table role="grid" aria-label={month.label} className={styles.grid}>
            <thead>
              <tr>
                {WEEKDAYS.map(([short, long]) => (
                  <th key={short} scope="col" abbr={long} className={styles.weekday}>
                    {short}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {month.weeks.map((week, w) => (
                <tr key={w}>
                  {week.map((date, i) => (
                    <td key={date ?? `pad-${i}`} className={styles.cell}>
                      {date ? (
                        <button
                          type="button"
                          ref={(el) => {
                            if (el) buttons.current.set(date, el);
                            else buttons.current.delete(date);
                          }}
                          className={styles.day}
                          data-open={byDate.has(date) || undefined}
                          tabIndex={date === focused ? 0 : -1}
                          aria-label={ariaLabel(date, byDate.get(date))}
                          aria-pressed={date === selected}
                          aria-disabled={!byDate.has(date) || undefined}
                          onClick={() => pick(date)}
                          onKeyDown={(e) => onKey(e, date)}
                        >
                          {Number(date.slice(8))}
                        </button>
                      ) : null}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {day ? (
          <Stack gap="tight">
            <Heading level={3} variant="subtitle">
              {day.label}
            </Heading>
            <Text tone="muted">{`${minutes} minutes`}</Text>
            <ul className={styles.times} aria-label={`Open times on ${day.label}`}>
              {day.slots.map((s) => (
                <li key={s.iso}>
                  <Button variant="secondary" fullWidth onClick={() => setSlot(s)}>
                    {s.time}
                  </Button>
                </li>
              ))}
            </ul>
          </Stack>
        ) : null}
      </div>
    </Stack>
  );
}
