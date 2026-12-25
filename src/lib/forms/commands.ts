// Form -> command helpers shared by every feature: a parser over an `op` table plus small typed
// readers. Booleans arrive as 'true' / 'false'; times as datetime-local values in `timeZone`.
import { PUBLISH_STATUSES, type Product } from '@/lib/data/types';
import { isTimeZone, zonedToUtc } from '@/lib/format/zoned';
import { slugify } from '@/lib/text/slugify';
import { FormError, formReader, optional, parseForm, type FormReader as Reader } from './formReader';

export type Parsed<C> = { ok: true; command: C } | { ok: false; message: string };

const BOOLEANS = ['true', 'false'] as const;

export const flag = (r: Reader, name: string): boolean => r.oneOf(name, BOOLEANS) === 'true';

/** Patch field: absent = untouched, present = read(). */
export const field = <K extends string, T>(r: Reader, name: K, read: () => T): Partial<Record<K, T>> =>
  r.raw(name) === undefined ? {} : ({ [name]: read() } as Partial<Record<K, T>>);

/** Title of a new product, offer or page, with the slug derived from it when left blank. */
export function titleAndSlug(r: Reader): { title: string; slug: string } {
  const title = r.required('title');
  return { title, slug: r.raw('slug') || slugify(title) };
}

/** Product cover image path (site bucket); blank = removed. Repo checks the folder. */
export const coverField = (r: Reader): Partial<Pick<Product, 'coverPath'>> => optional(r, 'coverPath', (v) => v);

/** Product title / subtitle / status / cover patch; blank subtitle = none. */
export const productPatch = (r: Reader): Partial<Pick<Product, 'title' | 'subtitle' | 'status' | 'coverPath'>> => ({
  ...field(r, 'title', () => r.required('title')),
  ...field(r, 'subtitle', () => r.raw('subtitle') || null),
  ...field(r, 'status', () => r.oneOf('status', PUBLISH_STATUSES)),
  ...coverField(r),
});

const DURATION = /^(?:(\d+):)?([0-5]?\d):([0-5]\d)$/;

/** Media length typed as h:mm:ss or m:ss, in seconds; blank = unknown (null). */
export function readDuration(r: Reader, name: string): number | null {
  const v = r.raw(name) ?? '';
  if (!v) return null;
  const m = DURATION.exec(v);
  if (!m) throw new FormError('Enter the length as h:mm:ss or m:ss.');
  return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

export function body(r: Reader): string {
  const v = r.raw('body');
  if (!v) throw new FormError('Write something first.');
  return v;
}

export function readTimeZone(r: Reader): string {
  const zone = r.required('timeZone');
  if (!isTimeZone(zone)) throw new FormError('Pick a valid time zone.');
  return zone;
}

/** Non-negative whole number (minutes, days, counts). Ranges are the DB's job. */
export function readWhole(r: Reader, name: string, label: string): number {
  const v = r.raw(name) ?? '';
  if (!/^\d+$/.test(v)) throw new FormError(`Enter a whole number for ${label}.`);
  return Number(v);
}

const CLOCK = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** `<input type="time">` value as minutes after midnight; '24:00' = end of day. */
export function readClock(r: Reader, name: string, label: string): number {
  const v = r.raw(name) ?? '';
  if (v === '24:00') return 1440;
  const m = CLOCK.exec(v);
  if (!m) throw new FormError(`Pick a valid ${label}.`);
  return Number(m[1]) * 60 + Number(m[2]);
}

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{3})?)?Z$/;

/** UTC instant the server rendered into the form (e.g. an offered slot). */
export function readIso(r: Reader, name: string, label: string): Date {
  const v = r.raw(name) ?? '';
  const at = ISO_INSTANT.test(v) ? new Date(v) : null;
  if (!at || Number.isNaN(at.getTime())) throw new FormError(`Pick a valid ${label}.`);
  return at;
}

/** datetime-local value `name`, typed in the form's `timeZone`, as a UTC instant. */
export function readInstant(r: Reader, name: string, label: string): Date {
  const at = zonedToUtc(r.raw(name) ?? '', readTimeZone(r));
  if (!at) throw new FormError(`Pick a valid ${label}.`);
  return at;
}

const nextDay = (date: string): string => new Date(Date.parse(`${date}T00:00Z`) + 86_400_000).toISOString().slice(0, 10);

/** `date` + `startTime` + `endTime` (DayTimeFields) in the posted zone. An end before the start is the next day. */
export function readDayTimes(r: Reader): { startsAt: Date; endsAt: Date } {
  const zone = readTimeZone(r);
  const [date, start, end] = [r.raw('date') ?? '', r.raw('startTime') ?? '', r.raw('endTime') ?? ''];
  if (!zonedToUtc(`${date}T00:00`, zone)) throw new FormError('Pick a valid date.');
  const startsAt = zonedToUtc(`${date}T${start}`, zone);
  if (!startsAt) throw new FormError('Pick a valid start time.');
  const endsAt = zonedToUtc(`${end < start ? nextDay(date) : date}T${end}`, zone);
  if (!endsAt) throw new FormError('Pick a valid end time.');
  if (endsAt <= startsAt) throw new FormError('The end must be after the start.');
  return { startsAt, endsAt };
}

export function parser<C extends { op: string }, Alias extends string = never>(table: Record<C['op'] | Alias, (r: Reader) => C>) {
  const ops = Object.keys(table) as (C['op'] | Alias)[];
  return (form: FormData): Parsed<C> => {
    const r = formReader(form);
    const parsed = parseForm(() => table[r.oneOf('op', ops)](r));
    return parsed.ok ? { ok: true, command: parsed.value } : parsed;
  };
}
