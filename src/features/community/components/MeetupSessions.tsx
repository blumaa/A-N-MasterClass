// Studio > one meetup's occurrences (Launch 6 item 8): edit or cancel one, this and following, or
// all (Kajabi scopes). Times are in the meetup's own zone (the coach zone), named in the labels.
import { ActionMenu, type ActionMenuItem } from '@/components/ActionMenu/ActionMenu';
import { Badge, Field, Heading, Input, ListGroup, ListItem, Stack, Text, Textarea } from '@/components/ui/mds';
import { describeRepeat } from '@/lib/calendar/describeRepeat';
import type { Meetup } from '@/lib/data/types';
import { formatInZone } from '@/lib/format/date';
import { utcToZonedInput } from '@/lib/format/zoned';
import type { StudioSession } from '../api/meetupSessions';
import { editEventsAction } from '../eventsActions';
import { EventsForm } from './EventsForm';
import { ScopeSelect } from './ScopeSelect';

type Ids = Record<string, string>;

function EditForm({ m, s, ids }: { m: Meetup; s: StudioSession; ids: Ids }) {
  const zone = `(${m.timeZone})`;
  return (
    <EventsForm fields={{ op: 'editOccurrence', timeZone: m.timeZone, ...ids }} submit="Save">
      <Field label="Title">
        <Input name="title" defaultValue={s.title} required />
      </Field>
      <Field label="Description">
        <Textarea name="description" defaultValue={s.description} rows={2} />
      </Field>
      <Field label={`Starts ${zone}`}>
        <Input type="datetime-local" name="startsAt" required defaultValue={utcToZonedInput(s.startsAt, m.timeZone)} />
      </Field>
      <Field label={`Ends ${zone}`}>
        <Input type="datetime-local" name="endsAt" required defaultValue={utcToZonedInput(s.endsAt, m.timeZone)} />
      </Field>
      <Field label="Replay (Vimeo link or id)">
        <Input name="replayVimeoId" defaultValue={s.replayVimeoId ?? ''} />
      </Field>
      {m.repeat ? <ScopeSelect /> : null}
    </EventsForm>
  );
}

const CANCELS = 'RSVPs to the cancelled events are removed.';

/** A series asks which dates, so its question is a form; a one-off only asks. */
function cancelItem(m: Meetup, ids: Ids): ActionMenuItem {
  const fields = { op: 'cancelOccurrence', ...ids };
  if (!m.repeat) return { label: 'Cancel event', fields, confirm: { title: 'Cancel this event?', description: CANCELS, cancelLabel: 'Keep event' }, done: 'Cancelled' };
  return {
    label: 'Cancel event',
    title: 'Cancel this event?',
    dialog: (
      <EventsForm variant="danger" fields={fields} submit="Cancel event" done="Cancelled">
        <Text>{CANCELS}</Text>
        <ScopeSelect />
      </EventsForm>
    ),
  };
}

function Session({ m, s }: { m: Meetup; s: StudioSession }) {
  const ids: Ids = { meetupId: m.id, occurrence: String(s.n), ...(m.repeat ? {} : { scope: 'all' }) };
  const when = formatInZone(s.startsAt, m.timeZone);
  return (
    <ListItem
      title={when}
      description={[...(s.title === m.title ? [] : [s.title]), s.rsvpCount === 1 ? '1 going' : `${s.rsvpCount} going`].join(' · ')}
      trailing={s.cancelled ? <Badge tone="neutral">Cancelled</Badge> : undefined}
      actions={
        s.cancelled ? undefined : (
          <ActionMenu
            label={`More for ${when}`}
            action={editEventsAction}
            items={[{ label: 'Edit', title: 'Edit event', dialog: <EditForm m={m} s={s} ids={ids} /> }, cancelItem(m, ids)]}
          />
        )
      }
    />
  );
}

type Props = { meetup: Meetup; past: readonly StudioSession[]; upcoming: readonly StudioSession[] };

export function MeetupSessions({ meetup: m, past, upcoming }: Props) {
  const repeats = describeRepeat(m);
  return (
    <Stack gap="base">
      <Text tone="muted">{repeats ? `Repeats: ${repeats}. ` : ''}Times are in {m.timeZone}.</Text>
      <Heading level={2} variant="subtitle">
        Upcoming
      </Heading>
      {upcoming.length === 0 ? <Text tone="muted">No upcoming events.</Text> : null}
      <ListGroup aria-label="Upcoming events">
        {upcoming.map((s) => (
          <Session key={s.key} m={m} s={s} />
        ))}
      </ListGroup>
      {past.length > 0 ? (
        <>
          <Heading level={2} variant="subtitle">
            Past
          </Heading>
          <ListGroup aria-label="Past events">
            {past.map((s) => (
              <Session key={s.key} m={m} s={s} />
            ))}
          </ListGroup>
        </>
      ) : null}
    </Stack>
  );
}
