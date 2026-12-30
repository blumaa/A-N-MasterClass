// Studio > Coaching > one session: when and with whom, private coach notes, move. Cancel: menu.
// The coach is not bound by the client cutoff (G19); overlaps are still refused.
import { ActionMenu, type ActionMenuItem } from '@/components/ActionMenu/ActionMenu';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { Badge, Field, Heading, Input, Stack, Text, Textarea } from '@/components/ui/mds';
import { formatInZone } from '@/lib/format/date';
import { utcToZonedInput } from '@/lib/format/zoned';
import type { StudioSessionDetail as Data } from '../api/studio';
import { editCoachingAction } from '../actions';
import { CoachingForm } from './forms';

const cancelItem = (sessionId: string): ActionMenuItem => ({
  label: 'Cancel session',
  fields: { op: 'cancel', sessionId },
  confirm: { title: 'Cancel this session?', cancelLabel: 'Keep session' },
  done: 'Session cancelled',
});

export function StudioSessionDetail({ data, timeZone }: { data: Data; timeZone: string }) {
  const { session: s, product, note } = data;
  const scheduled = s.status === 'scheduled';
  return (
    <Stack gap="loose">
      <Stack gap="tight">
        <PageHeader
          title={s.title}
          level={2}
          description={`${product.title} · ${s.clientName ?? 'Group session'}`}
          badges={scheduled ? undefined : <Badge tone="neutral">Cancelled</Badge>}
          actions={<ActionMenu label={`More for ${s.title}`} action={editCoachingAction} items={scheduled ? [cancelItem(s.id)] : []} />}
        />
        <Text>{`${formatInZone(s.startsAt, timeZone)} – ${formatInZone(s.endsAt, timeZone)}`}</Text>
        {s.outOfSync ? (
          <Stack gap="tight">
            <Badge tone="warning">Not synced to Google Calendar</Badge>
            <CoachingForm inline submit="Sync again" fields={{ op: 'syncAgain', sessionId: s.id }} />
          </Stack>
        ) : null}
        {s.agenda ? <Text>{`Agenda: ${s.agenda}`}</Text> : null}
        {s.location ? <Text>{`Join link: ${s.location}`}</Text> : null}
      </Stack>
      <Stack gap="base">
        <Heading level={3} variant="subtitle">
          Notes
        </Heading>
        <Text tone="muted">Only staff see these notes.</Text>
        <CoachingForm fields={{ op: 'saveNote', sessionId: s.id }} submit="Save notes">
          <Field label="Notes">
            <Textarea name="body" rows={6} defaultValue={note} />
          </Field>
        </CoachingForm>
      </Stack>
      {scheduled ? (
        <Stack gap="base">
          <Heading level={3} variant="subtitle">
            Move
          </Heading>
          <CoachingForm fields={{ op: 'reschedule', sessionId: s.id, timeZone }} submit="Move session" done="Session moved">
            <Field label="New start" hint={`Your time zone: ${timeZone}.`}>
              <Input type="datetime-local" name="startsAt" step={900} defaultValue={utcToZonedInput(s.startsAt, timeZone)} required />
            </Field>
          </CoachingForm>
        </Stack>
      ) : null}
    </Stack>
  );
}
