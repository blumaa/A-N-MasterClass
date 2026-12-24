// Studio > community > meetups (G14): scheduled event with an external join link, optional
// discussion channel, time zone, repeat, and a Vimeo replay added afterwards. Single events of a
// series are edited on the meetup's own page (MeetupSessions). Clubs (G32) reuse it with a fixed
// group and channel.
import { Field, Heading, Input, Stack, Text, Textarea } from '@/components/ui/mds';
import type { AccessGroup, Channel, Meetup } from '@/lib/data/types';
import { ButtonLink } from '@/components/ui/links';
import { EventsForm } from './EventsForm';
import { RepeatFields } from './RepeatFields';
import { RowSelect } from '@/components/fields/fields';
import { TimeFields } from '@/components/fields/TimeFields';
import styles from './community.module.css';

const DEFAULT_ZONE = 'UTC';

/** `channels` absent: the channel is fixed, no picker. */
function Details({ m, channels }: { m?: Meetup; channels?: readonly Channel[] }) {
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
      {channels ? (
        <RowSelect name="channelId" label="Discussion channel" value={m?.channelId ?? ''} options={channels} none="None" />
      ) : null}
      <TimeFields timeZone={m?.timeZone ?? DEFAULT_ZONE} startsAt={m?.startsAt} endsAt={m?.endsAt} />
      <RepeatFields repeat={m?.repeat} />
    </>
  );
}

type Row = Meetup & { rsvpCount: number };
type Picked = { groups: readonly AccessGroup[]; channels: readonly Channel[]; fixed?: never };
type Fixed = { fixed: { accessGroupId: string; channelId: string }; groups?: never; channels?: never };
type Props = {
  communityId: string;
  meetups: readonly Row[];
  /** What one event is called here. */
  noun?: 'meetup' | 'meeting';
  /** Page with the events of one meetup. */
  sessionHref: (meetupId: string) => string;
} & (Picked | Fixed);

export function MeetupEditor({ communityId, groups, channels, fixed, meetups, noun = 'meetup', sessionHref }: Props) {
  const title = noun === 'meetup' ? 'Meetups' : 'Meetings';
  return (
    <Stack gap="base">
      <Heading level={2} variant="subtitle">
        {title}
      </Heading>
      <Text tone="muted">The join link shows to members 15 minutes before the start.</Text>
      <ul aria-label={title} className={styles.rows}>
        {meetups.map((m) => (
          <li key={m.id} className={styles.channelRow}>
            {m.repeat ? null : <Text variant="note">{m.rsvpCount === 1 ? '1 going' : `${m.rsvpCount} going`}</Text>}
            <ButtonLink href={sessionHref(m.id)} variant="ghost">
              {m.repeat ? 'Events in this series' : 'Edit or cancel'}
            </ButtonLink>
            <EventsForm fields={{ op: 'updateMeetup', meetupId: m.id }} submit="Save">
              <Details m={m} channels={channels} />
              <Field label="Replay (Vimeo link or id)">
                <Input name="replayVimeoId" defaultValue={m.replayVimeoId ?? ''} />
              </Field>
            </EventsForm>
            <EventsForm
              inline
              variant="ghost"
              submit="Delete"
              confirm={{ title: `Delete ${noun} "${m.title}"?` }}
              fields={{ op: 'deleteMeetup', meetupId: m.id }}
            />
          </li>
        ))}
      </ul>
      <Heading level={3} variant="label">
        New {noun}
      </Heading>
      <EventsForm fields={{ op: 'createMeetup', communityId, ...fixed }} submit={`Add ${noun}`}>
        {groups ? <RowSelect name="accessGroupId" label="Access group" value={groups[0]?.id ?? ''} options={groups} /> : null}
        <Details channels={channels} />
      </EventsForm>
    </Stack>
  );
}
