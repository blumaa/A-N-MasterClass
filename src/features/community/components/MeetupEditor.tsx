// Studio > community > meetups (G14): scheduled event with an external join link, optional
// discussion channel, time zone, repeat, and a Vimeo replay added afterwards. Single events of a
// series are edited on the meetup's own page (MeetupSessions). Club meetings: MeetingDialog.
import { ActionMenu } from '@/components/ActionMenu/ActionMenu';
import { DialogButton } from '@/components/Dialog/DialogButton';
import { SubHead } from '@/components/SubHead/SubHead';
import { EmptyState, Field, Input, ListGroup, Stack, Textarea } from '@/components/ui/mds';
import type { AccessGroup, Channel, Meetup } from '@/lib/data/types';
import { LinkRow } from '@/components/ui/links';
import { describeRepeat } from '@/lib/calendar/describeRepeat';
import { formatInZone } from '@/lib/format/date';
import { editEventsAction } from '../eventsActions';
import { EventsForm } from './EventsForm';
import { RepeatFields } from './RepeatFields';
import { RowSelect } from '@/components/fields/fields';
import { TimeFields } from '@/components/fields/TimeFields';

const DEFAULT_ZONE = 'UTC';

function Details({ m, channels }: { m?: Meetup; channels: readonly Channel[] }) {
  return (
    <>
      <Field label="Title">
        <Input name="title" defaultValue={m?.title} required />
      </Field>
      <Field label="Description">
        <Textarea name="description" defaultValue={m?.description} rows={3} />
      </Field>
      <Field label="Join link (https)">
        <Input type="url" name="location" defaultValue={m?.location} required />
      </Field>
      <RowSelect name="channelId" label="Discussion group" value={m?.channelId ?? ''} options={channels} none="None" />
      <TimeFields timeZone={m?.timeZone ?? DEFAULT_ZONE} startsAt={m?.startsAt} endsAt={m?.endsAt} />
      <RepeatFields repeat={m?.repeat} />
    </>
  );
}

type Row = Meetup & { rsvpCount: number };
type Props = {
  communityId: string;
  groups: readonly AccessGroup[];
  channels: readonly Channel[];
  meetups: readonly Row[];
  /** Page with the events of one meetup. */
  sessionHref: (meetupId: string) => string;
};

function MeetupRow({ m, channels, href }: { m: Row; channels: readonly Channel[]; href: string }) {
  const repeats = describeRepeat(m);
  const going = m.rsvpCount === 1 ? '1 going' : `${m.rsvpCount} going`;
  return (
    <LinkRow
      href={href}
      title={m.title}
      // RSVPs belong to one event, so a series shows how it repeats instead.
      description={`${formatInZone(m.startsAt, m.timeZone)} · ${repeats ?? going}`}
      actions={
        <ActionMenu
          label={`More for ${m.title}`}
          action={editEventsAction}
          items={[
            {
              label: m.repeat ? 'Edit series' : 'Edit',
              title: `Edit ${m.title}`,
              dialog: (
                <EventsForm fields={{ op: 'updateMeetup', meetupId: m.id }} submit="Save">
                  <Details m={m} channels={channels} />
                  <Field label="Replay (Vimeo link or id)">
                    <Input name="replayVimeoId" defaultValue={m.replayVimeoId ?? ''} />
                  </Field>
                </EventsForm>
              ),
            },
            { label: 'Delete', fields: { op: 'deleteMeetup', meetupId: m.id }, confirm: { title: `Delete meetup "${m.title}"?` }, done: 'Deleted' },
          ]}
        />
      }
    />
  );
}

export function MeetupEditor({ communityId, groups, channels, meetups, sessionHref }: Props) {
  return (
    <Stack gap="base">
      <SubHead
        title="Meetups"
        description="The join link shows to members 15 minutes before the start. Open a meetup to change or cancel one date."
        action={
          <DialogButton label="New meetup">
            <EventsForm fields={{ op: 'createMeetup', communityId }} submit="Create meetup" done="Meetup created">
              <RowSelect name="accessGroupId" label="Access level" value={groups[0]?.id ?? ''} options={groups} />
              <Details channels={channels} />
            </EventsForm>
          </DialogButton>
        }
      />
      {meetups.length === 0 ? (
        <EmptyState title="No meetups yet" />
      ) : (
        <ListGroup aria-label="Meetups">
          {meetups.map((m) => (
            <MeetupRow key={m.id} m={m} channels={channels} href={sessionHref(m.id)} />
          ))}
        </ListGroup>
      )}
    </Stack>
  );
}
