// Studio > Coaching > Sessions: upcoming sessions, and scheduling a group session (its own
// page).
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { RowSelect } from '@/components/fields/fields';
import { LinkRow } from '@/components/ui/links';
import { Badge, EmptyState, Field, Input, ListGroup, Stack, Textarea } from '@/components/ui/mds';
import type { Product } from '@/lib/data/types';
import { formatInZone } from '@/lib/format/date';
import type { StudioSession } from '../api/studio';
import { durationLabel } from '../display';
import { studioCoachingHref, studioSessionHref } from '../paths';
import { CoachingForm } from './forms';
import { PresetSelect } from './PresetSelect';

export function StudioSessions({ upcoming, timeZone }: { upcoming: readonly StudioSession[]; timeZone: string }) {
  if (upcoming.length === 0) return <EmptyState title="No upcoming sessions" description="Booked and scheduled sessions show here." />;
  return (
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
  );
}

const LENGTHS = [15, 30, 45, 60, 90, 120, 180];

/** Times post as datetime-local in the coach zone (hidden field; settings own the zone). */
export function GroupSessionForm({ products, timeZone }: { products: readonly Product[]; timeZone: string }) {
  return (
    <Stack gap="loose">
      <PageHeader
        title="Schedule group session"
        crumbs={[{ label: 'Coaching', href: studioCoachingHref }]}
        description="Everyone with access to the product can join."
      />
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
