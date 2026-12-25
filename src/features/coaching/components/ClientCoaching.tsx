// Client page of a coaching product (Kajabi Coaching + Scheduler): balance, booking with the
// coach's open slots, and the client's upcoming and past sessions. Times in the client's zone,
// the coach's zone as secondary.
import type { ReactNode } from 'react';
import { LinkRow } from '@/components/ui/links';
import { Badge, EmptyState, Field, Heading, ListGroup, Stack, Text, Textarea } from '@/components/ui/mds';
import { zonedText } from '@/lib/time/zonedText';
import type { ClientCoaching as Data, ClientSession } from '../api/booking';
import { bookingCalendar } from '../display';
import { sessionHref } from '../paths';
import { SlotPicker } from './SlotPicker';

type Zones = { viewerZone: string; coachZone: string };

function when(d: Date, { viewerZone, coachZone }: Zones): string {
  const t = zonedText([d], viewerZone, coachZone);
  return t.own ? `${t.local} · Coach: ${t.own}` : t.local;
}

function Sessions({ label, sessions, product, zones }: { label: string; sessions: ClientSession[]; product: string; zones: Zones }) {
  if (sessions.length === 0) return null;
  return (
    <Stack gap="base">
      <Heading level={2} variant="subtitle">
        {label}
      </Heading>
      <ListGroup aria-label={label}>
        {sessions.map((s) => (
          <LinkRow
            key={s.id}
            href={sessionHref(product, s.id)}
            title={s.clientId ? s.title : `${s.title} (group)`}
            description={when(s.startsAt, zones)}
            trailing={s.status === 'cancelled' ? <Badge tone="neutral">Cancelled</Badge> : undefined}
          />
        ))}
      </ListGroup>
    </Stack>
  );
}

function Booking({ data, viewerZone }: { data: Data; viewerZone: string }) {
  const { program, remaining, slots, calendarDown, settings, product } = data;
  if (program.kind !== 'one_on_one') return null;
  if (remaining === 0) return <Text>All your sessions are booked.</Text>;
  return (
    <Stack gap="base">
      <Heading level={2} variant="subtitle">
        Book a session
      </Heading>
      <Text>{`${remaining} of ${program.sessionsIncluded} sessions left · ${program.sessionMinutes} minutes each.`}</Text>
      {calendarDown ? (
        <Text role="status" tone="warning">
          The coach&apos;s calendar cannot be checked right now. Try again in a few minutes.
        </Text>
      ) : slots.length === 0 ? (
        <EmptyState title="No open times" description="The coach has no free times in the booking window. Check back later." />
      ) : (
        // Keyed by the balance: a booking remounts the picker at step one.
        <SlotPicker
          key={remaining}
          calendar={bookingCalendar(slots, viewerZone)}
          timeZone={viewerZone}
          coachZone={settings.timeZone}
          minutes={program.sessionMinutes}
          fields={{ op: 'book', productId: product.id }}
          submit="Book"
          done="Session booked"
        >
          <Field label="What would you like to work on? (optional)">
            <Textarea name="agenda" rows={3} />
          </Field>
        </SlotPicker>
      )}
      <Text tone="muted">{`You can move or cancel a session until ${settings.cancelCutoffHours} hours before it starts.`}</Text>
    </Stack>
  );
}

/** What the coaching is, in one line. */
const summary = ({ kind, sessionsIncluded, sessionMinutes }: Data['program']): string =>
  kind === 'one_on_one'
    ? `${sessionsIncluded} one-to-one ${sessionsIncluded === 1 ? 'session' : 'sessions'}, ${sessionMinutes} minutes each.`
    : `Group sessions, ${sessionMinutes} minutes each.`;

/** viewerZone: the client's zone (viewer zone cookie, else the coach's). offer: price and Buy, for people without access. */
export function ClientCoaching({ data, viewerZone, offer }: { data: Data; viewerZone: string; offer?: ReactNode }) {
  const { product, program, hasAccess, isEditor, settings } = data;
  const zones = { viewerZone, coachZone: settings.timeZone };
  return (
    <Stack gap="loose">
      <Stack gap="tight">
        <Heading level={1} variant="title">
          {product.title}
        </Heading>
        {product.subtitle ? <Text tone="muted">{product.subtitle}</Text> : null}
        <Text>{summary(program)}</Text>
      </Stack>
      {hasAccess ? (
        <Booking data={data} viewerZone={viewerZone} />
      ) : (
        (offer ?? (isEditor ? <Text>Staff preview: clients with access book here.</Text> : null))
      )}
      <Sessions label="Upcoming sessions" sessions={data.upcoming} product={product.slug} zones={zones} />
      <Sessions label="Past sessions" sessions={data.past} product={product.slug} zones={zones} />
    </Stack>
  );
}
