// Studio > Coaching > Sessions: upcoming sessions, and a dialog to schedule a group session.
import { DialogButton } from '@/components/Dialog/DialogButton';
import { ListBrowser } from '@/components/ListBrowser/ListBrowser';
import { RowSelect } from '@/components/fields/fields';
import { Badge, Field, Input, Textarea } from '@/components/ui/mds';
import type { Product } from '@/lib/data/types';
import { formatInZone } from '@/lib/format/date';
import type { StudioSession } from '../api/studio';
import { durationLabel } from '../display';
import { studioSessionHref } from '../paths';
import { CoachingForm } from './forms';
import { PresetSelect } from './PresetSelect';

type Props = {
  upcoming: readonly StudioSession[];
  /** Group products: only their sessions are scheduled by the coach; 1:1 clients book their own. */
  groups: readonly Product[];
  timeZone: string;
};

export function StudioSessions({ upcoming, groups, timeZone }: Props) {
  const rows = upcoming.map((s) => ({
    href: studioSessionHref(s.id),
    title: s.clientName ? `${s.title} with ${s.clientName}` : `${s.title} (group)`,
    description: formatInZone(s.startsAt, timeZone),
    trailing: s.outOfSync ? <Badge tone="warning">Not synced</Badge> : undefined,
  }));
  const action =
    groups.length > 0 ? (
      <DialogButton label="New group session">
        <GroupSessionForm products={groups} timeZone={timeZone} />
      </DialogButton>
    ) : undefined;
  const empty = { title: 'No upcoming sessions', description: 'Booked and scheduled sessions show here.' };
  return <ListBrowser label="Search upcoming sessions" sections={[{ value: 'sessions', label: 'Upcoming sessions', action, rows, empty }]} />;
}

const LENGTHS = [15, 30, 45, 60, 90, 120, 180];

/** Times post as datetime-local in the coach zone (hidden field; settings own the zone). */
function GroupSessionForm({ products, timeZone }: { products: readonly Product[]; timeZone: string }) {
  return (
    <CoachingForm fields={{ op: 'createSession', timeZone }} submit="Schedule" done="Session scheduled">
      <RowSelect name="productId" label="Product" value={products[0]!.id} options={products} />
      <Field label="Title" hint="Everyone with access to the product can join.">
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
  );
}
