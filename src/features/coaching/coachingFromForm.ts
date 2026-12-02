// Coaching forms -> commands. Studio posts schedule numbers as whole numbers, the weekly hours as
// minute rows, and coach-scheduled times as datetime-local in `timeZone`. Clients post an
// offered slot as the UTC instant the page rendered.
import { titleAndSlug, parser, productPatch, readClock, readInstant, readIso, readTimeZone, readWhole } from '@/lib/forms/commands';
import { FormError, type FormReader as Reader } from '@/lib/forms/formReader';
import { COACHING_KINDS } from '@/lib/data/types';
import type { BookingCommand } from './api/booking';
import type { CoachingCommand } from './api/studio';
import { weekProblem } from './week';

const WEEKDAYS = ['0', '1', '2', '3', '4', '5', '6'] as const;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function date(r: Reader): string {
  const v = r.raw('date') ?? '';
  if (!DATE.test(v)) throw new FormError('Pick a valid date.');
  return v;
}

/** Both times blank = unavailable that day. */
function overrideHours(r: Reader) {
  if (!r.raw('start') && !r.raw('end')) return { startMinute: null, endMinute: null };
  return { startMinute: readClock(r, 'start', 'start time'), endMinute: readClock(r, 'end', 'end time') };
}

/** Minutes after midnight as posted by the week editor's selects (0 to 1440). */
function minute(v: string | undefined, label: string): number {
  const n = Number(v);
  if (!v || !Number.isInteger(n) || n < 0 || n > 1440) throw new FormError(`Pick a valid ${label}.`);
  return n;
}

/** The week editor posts one weekday/start/end triple per window; none = no hours. */
function week(r: Reader) {
  const [days, starts, ends] = [r.rows('weekday'), r.rows('start'), r.rows('end')];
  const rules = days.map((d, i) => {
    if (!(WEEKDAYS as readonly string[]).includes(d)) throw new FormError(`Unknown weekday: ${d}.`);
    return { weekday: Number(d), startMinute: minute(starts[i], 'start time'), endMinute: minute(ends[i], 'end time') };
  });
  const problem = weekProblem(rules);
  if (problem) throw new FormError(problem);
  return rules;
}

const STUDIO:Record<CoachingCommand['op'], (r: Reader) => CoachingCommand> = {
  createProgram: (r) => ({ op: 'createProgram', ...titleAndSlug(r) }),
  updateProduct: (r) => ({
    op: 'updateProduct',
    productId: r.required('productId'),
    patch: productPatch(r),
  }),
  saveProgram: (r) => ({
    op: 'saveProgram',
    productId: r.required('productId'),
    kind: r.oneOf('kind', COACHING_KINDS),
    sessionMinutes: readWhole(r, 'sessionMinutes', 'session length'),
    sessionsIncluded: readWhole(r, 'sessionsIncluded', 'sessions included'),
    location: r.raw('location') || null,
  }),
  saveSettings: (r) => ({
    op: 'saveSettings',
    timeZone: readTimeZone(r),
    bufferBeforeMin: readWhole(r, 'bufferBeforeMin', 'buffer before'),
    bufferAfterMin: readWhole(r, 'bufferAfterMin', 'buffer after'),
    minNoticeMin: readWhole(r, 'minNoticeMin', 'minimum notice'),
    windowDays: readWhole(r, 'windowDays', 'booking window'),
    cancelCutoffHours: readWhole(r, 'cancelCutoffHours', 'cancellation cutoff'),
  }),
  saveWeek: (r) => ({ op: 'saveWeek', rules: week(r) }),
  addOverride: (r) => ({ op: 'addOverride', date: date(r), ...overrideHours(r) }),
  deleteOverride: (r) => ({ op: 'deleteOverride', overrideId: r.required('overrideId') }),
  createSession: (r) => ({
    op: 'createSession',
    productId: r.required('productId'),
    title: r.required('title'),
    startsAt: readInstant(r, 'startsAt', 'start time'),
    minutes: readWhole(r, 'minutes', 'length'),
    agenda: r.raw('agenda') ?? '',
  }),
  reschedule: (r) => ({ op: 'reschedule', sessionId: r.required('sessionId'), startsAt: readInstant(r, 'startsAt', 'start time') }),
  cancel: (r) => ({ op: 'cancel', sessionId: r.required('sessionId') }),
  saveNote: (r) => ({ op: 'saveNote', sessionId: r.required('sessionId'), body: r.raw('body') ?? '' }),
  syncAgain: (r) => ({ op: 'syncAgain', sessionId: r.required('sessionId') }),
};

const slot = (r: Reader): Date => readIso(r, 'slot', 'time');

const BOOKING: Record<BookingCommand['op'], (r: Reader) => BookingCommand> = {
  book: (r) => ({ op: 'book', productId: r.required('productId'), startsAt: slot(r), agenda: r.raw('agenda') ?? '' }),
  reschedule: (r) => ({ op: 'reschedule', sessionId: r.required('sessionId'), startsAt: slot(r) }),
  cancel: (r) => ({ op: 'cancel', sessionId: r.required('sessionId') }),
};

export const coachingCommandFromForm = parser<CoachingCommand>(STUDIO);
export const bookingCommandFromForm = parser<BookingCommand>(BOOKING);
