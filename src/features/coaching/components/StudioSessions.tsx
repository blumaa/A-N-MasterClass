// Studio > Coaching > Sessions: upcoming sessions, and scheduling a group session (its own
// page, offered only when a group product exists).
import { RowSelect } from '@/components/fields/fields';
import { BackLink, ButtonLink, LinkRow } from '@/components/ui/links';
import { Badge, EmptyState, Field, Heading, Input, ListGroup, Stack, Text, Textarea } from '@/components/ui/mds';
import type { Product } from '@/lib/data/types';
import { formatInZone } from '@/lib/format/date';
import type { StudioSession } from '../api/studio';
import { durationLabel } from '../display';
import { studioCoachingHref, studioNewSessionHref, studioSessionHref } from '../paths';
import { CoachingForm } from './forms';
import { PresetSelect } from './PresetSelect';

type Props = { upcoming: readonly StudioSession[]; timeZone: string; canSchedule: boolean };

export function StudioSessions({ upcoming, timeZone, canSchedule }: Props) {
  return (
    <Stack gap="base">
      {canSchedule ? (
        <span>
          <ButtonLink href={studioNewSessionHref} variant="secondary">
            Schedule group session
          </ButtonLink>
        </span>
      ) : null}
      {upcoming.length === 0 ? (
        <EmptyState title="No upcoming sessions" description="Booked and scheduled sessions show here." />
      ) : (
        <ListGroup aria-label="Upcoming sessions">
          {upcoming.map((s) => (
            <LinkRow
              key={s.id}
              href={studioSessionHref(s.id)}
              title={s.clientName ? `${s.title} with ${s.clientName}` : `${s.title} (group)`}
              description={formatInZone(s.startsAt, timeZone)}
              trailing={s.outOfSync ? <Badge tone="warning">Not synced</Badge> : undefined}
            />
          ))}
        </ListGroup>
      )}
    </Stack>
  );
}

const LENGTHS = [15, 30, 45, 60, 90, 120, 180];

/** Times post as datetime-local in the coach zone (hidden field; settings own the zone). */
export function GroupSessionForm({ products, timeZone }: { products: readonly Product[]; timeZone: string }) {
  return (
    <Stack gap="loose">
      <Stack gap="tight">
        <BackLink href={studioCoachingHref}>Sessions</BackLink>
        <Heading level={1} variant="title">
          Schedule group session
        </Heading>
        <Text tone="muted">Everyone with access to the product can join.</Text>
      </Stack>
      <CoachingForm fields={{ op: 'createSession', timeZone }} submit="Schedule" done="Session scheduled">
        <RowSelect name="productId" label="Product" value={products[0]!.id} options={products} />
        <Field label="Title">
          <Input name="title" required />
        </Field>
        <Field label="Starts" hint={`Your time zone: ${timeZone}.`}>
          <Input type="datetime-local" name="startsAt" step={900} required />
        </Field>
        <PresetSelect name="minutes" label="Length" value={60} presets={LENGTHS} format={durationLabel} />
        <Field label="Agenda">
          <Textarea name="agenda" rows={3} />
        </Field>
      </CoachingForm>
    </Stack>
  );
}
