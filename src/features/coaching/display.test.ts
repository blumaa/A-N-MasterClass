import { describe, expect, it } from 'vitest';
import { bookingCalendar, clockLabel, dayLabel, durationLabel, withCurrent, WEEKDAY_NAMES } from './display';

describe('dayLabel', () => {
  it('names a calendar date without shifting it through a time zone', () => {
    expect(dayLabel('2026-12-24')).toBe('Thursday, December 24, 2026');
    expect(dayLabel('2027-01-01')).toBe('Friday, January 1, 2027');
  });
});

const slotDays = (slots: Date[], zone: string) =>
  bookingCalendar(slots, zone).days.map((d) => ({ label: d.short, slots: d.slots }));

describe('clockLabel', () => {
  it('renders minutes after midnight as HH:MM', () => {
    expect(clockLabel(0)).toBe('00:00');
    expect(clockLabel(9 * 60 + 5)).toBe('09:05');
    expect(clockLabel(1440)).toBe('24:00');
  });
});

describe('slotDays', () => {
  it('groups slots by local day in the coach zone, keeping the UTC instant', () => {
    const slots = ['2026-11-11T08:00:00Z', '2026-11-11T22:30:00Z', '2026-11-12T08:00:00Z'].map((s) => new Date(s));
    const days = slotDays(slots, 'Europe/Berlin');
    // 22:30 UTC = 23:30 Berlin, still Wednesday.
    expect(days.map((d) => d.label)).toEqual(['Wed, Nov 11', 'Thu, Nov 12']);
    expect(days[0]!.slots).toEqual([
      { iso: '2026-11-11T08:00:00.000Z', time: '09:00' },
      { iso: '2026-11-11T22:30:00.000Z', time: '23:30' },
    ]);
  });
});

describe('slotDays in the client zone', () => {
  const at = (iso: string) => new Date(iso);
  const view = (slots: Date[], zone: string) => slotDays(slots, zone).map((d) => [d.label, d.slots.map((s) => s.time)]);

  it('late evening in Berlin is the next morning in Tokyo, so days regroup', () => {
    // Wed 22:30 Berlin and Thu 09:00 Berlin.
    const slots = [at('2026-11-11T21:30:00Z'), at('2026-11-12T08:00:00Z')];
    expect(view(slots, 'Europe/Berlin')).toEqual([
      ['Wed, Nov 11', ['22:30']],
      ['Thu, Nov 12', ['09:00']],
    ]);
    expect(view(slots, 'Asia/Tokyo')).toEqual([['Thu, Nov 12', ['06:30', '17:00']]]);
  });

  it('follows each zone across DST: Berlin changes on Oct 25, New York on Nov 1, Tokyo never', () => {
    // 19:00 Berlin on Sat Oct 24 (summer time), Mon Oct 26 and Mon Nov 2 (winter time).
    const slots = [at('2026-10-24T17:00:00Z'), at('2026-10-26T18:00:00Z'), at('2026-11-02T18:00:00Z')];
    expect(view(slots, 'Europe/Berlin').map(([, t]) => t)).toEqual([['19:00'], ['19:00'], ['19:00']]);
    expect(view(slots, 'America/New_York')).toEqual([
      ['Sat, Oct 24', ['13:00']],
      ['Mon, Oct 26', ['14:00']],
      ['Mon, Nov 2', ['13:00']],
    ]);
    expect(view(slots, 'Asia/Tokyo')).toEqual([
      ['Sun, Oct 25', ['02:00']],
      ['Tue, Oct 27', ['03:00']],
      ['Tue, Nov 3', ['03:00']],
    ]);
  });
});

describe('bookingCalendar', () => {
  const at = (iso: string) => new Date(iso);

  it('keys days by local date in the zone, with labels and slot times', () => {
    // Wed 22:30 Berlin = Thu 06:30 Tokyo.
    const cal = bookingCalendar([at('2026-11-11T21:30:00Z'), at('2026-11-12T08:00:00Z')], 'Asia/Tokyo');
    expect(cal.days).toEqual([
      {
        date: '2026-11-12',
        label: 'Thursday, November 12',
        short: 'Thu, Nov 12',
        slots: [
          { iso: '2026-11-11T21:30:00.000Z', time: '06:30' },
          { iso: '2026-11-12T08:00:00.000Z', time: '17:00' },
        ],
      },
    ]);
  });

  it('lays out every month from first to last open day, Monday first, padded with null', () => {
    const cal = bookingCalendar([at('2026-11-30T10:00:00Z'), at('2026-12-01T10:00:00Z')], 'UTC');
    expect(cal.months.map((m) => [m.key, m.label])).toEqual([
      ['2026-11', 'November 2026'],
      ['2026-12', 'December 2026'],
    ]);
    // Nov 1 2026 is a Sunday: six blanks, then the 1st.
    const nov = cal.months[0]!.weeks;
    expect(nov[0]).toEqual([null, null, null, null, null, null, '2026-11-01']);
    expect(nov.at(-1)).toEqual(['2026-11-30', null, null, null, null, null, null]);
    expect(nov.every((w) => w.length === 7)).toBe(true);
    // Dec 1 2026 is a Tuesday.
    expect(cal.months[1]!.weeks[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
  });

  it('has no days and no months without slots', () => {
    expect(bookingCalendar([], 'UTC')).toEqual({ days: [], months: [] });
  });
});

describe('durationLabel', () => {
  it('names minutes in the largest whole unit', () => {
    expect(durationLabel(0)).toBe('None');
    expect(durationLabel(15)).toBe('15 minutes');
    expect(durationLabel(60)).toBe('1 hour');
    expect(durationLabel(90)).toBe('1 hour 30 minutes');
    expect(durationLabel(720)).toBe('12 hours');
    expect(durationLabel(1440)).toBe('1 day');
    expect(durationLabel(2880)).toBe('2 days');
  });
});

describe('withCurrent', () => {
  it('keeps a stored value that is not a preset, in order', () => {
    expect(withCurrent([0, 15, 30], 20)).toEqual([0, 15, 20, 30]);
    expect(withCurrent([0, 15, 30], 15)).toEqual([0, 15, 30]);
  });
});

describe('WEEKDAY_NAMES', () => {
  it('starts on Sunday like Date.getDay', () => {
    expect(WEEKDAY_NAMES[0]).toBe('Sunday');
    expect(WEEKDAY_NAMES[1]).toBe('Monday');
  });
});
