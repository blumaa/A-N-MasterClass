// Studio club calendar dialog (G32): add a meeting on a day, edit one date of a series, or edit a
// whole meeting. Opened and closed by the URL, see api/clubDialog.
import { DayTimeFields } from '@/components/fields/DayTimeFields';
import { TimeZoneSelect } from '@/components/fields/fields';
import { RouteModal } from '@/components/RouteModal/RouteModal';
import { ButtonLink } from '@/components/ui/links';
import { Field, Input, Stack, Text, Textarea } from '@/components/ui/mds';
import { describeRepeat } from '@/lib/calendar/describeRepeat';
import type { Meetup } from '@/lib/data/types';
import { utcToZonedInput } from '@/lib/format/zoned';
import type { ClubDialog } from '../api/clubDialog';
import type { MeetupItem } from '../api/meetups';
import { MeetingDialogForm } from './MeetingDialogForm';
import { RepeatFields } from './RepeatFields';
import { ScopeSelect } from './ScopeSelect';

type Links = { closeHref: string; seriesHref: (meetupId: string) => string };
type Props = Links & {
  dialog: ClubDialog;
  /** Zone the calendar shows; new meetings start in it. */
  timeZone: string;
  /** The club's group in the community. */
  target: { communityId: string; accessGroupId: string; channelId: string };
};

const NEW = { start: '19:00', end: '20:00' };

function dayTimes({ startsAt, endsAt, timeZone }: Pick<Meetup, 'startsAt' | 'endsAt' | 'timeZone'>) {
  const [start, end] = [utcToZonedInput(startsAt, timeZone), utcToZonedInput(endsAt, timeZone)];
  return { date: start.slice(0, 10), start: start.slice(11), end: end.slice(11) };
}

function Words({ title, description }: { title?: string; description?: string }) {
  return (
    <>
      <Field label="Title">
        <Input name="title" defaultValue={title} required />
      </Field>
      <Field label="Description">
        <Textarea name="description" defaultValue={description} rows={3} />
      </Field>
    </>
  );
}

const JoinLink = ({ location }: { location: string }) => (
  <Field label="Join link (https)" hint="Members see it 15 minutes before the start.">
    <Input type="url" name="location" defaultValue={location} required />
  </Field>
);

const Replay = ({ id }: { id: string | null }) => (
  <Field label="Replay (Vimeo link or id)">
    <Input name="replayVimeoId" defaultValue={id ?? ''} />
  </Field>
);

function OneDate({ m, closeHref, seriesHref }: { m: MeetupItem } & Links) {
  const ids = { meetupId: m.id, occurrence: String(m.occurrence) };
  return (
    <Stack gap="loose">
      <Text tone="muted">
        {`Repeats: ${describeRepeat(m)}. Times are in ${m.timeZone}.`}
      </Text>
      <MeetingDialogForm closeHref={closeHref} fields={{ op: 'editOccurrence', timeZone: m.timeZone, ...ids }} submit="Save">
        <Words title={m.title} description={m.description} />
        <DayTimeFields {...dayTimes(m)} />
        {m.state === 'past' ? <Replay id={m.replayVimeoId} /> : null}
        <ScopeSelect noun="meeting" />
      </MeetingDialogForm>
      <span>
        <ButtonLink href={seriesHref(m.id)} variant="secondary" size="sm">
          Change join link or repeat
        </ButtonLink>
      </span>
      <MeetingDialogForm
        closeHref={closeHref}
        inline
        variant="ghost"
        submit="Cancel meeting"
        done="Cancelled"
        confirm={{ title: 'Cancel this meeting?', description: 'RSVPs to the cancelled meetings are removed.', cancelLabel: 'Keep meeting' }}
        fields={{ op: 'cancelOccurrence', ...ids }}
      >
        <ScopeSelect noun="meeting" />
      </MeetingDialogForm>
    </Stack>
  );
}

function Whole({ m, ended, closeHref }: { m: Meetup; ended: boolean; closeHref: string }) {
  return (
    <Stack gap="loose">
      {m.repeat ? <Text tone="muted">The date is the first meeting. Changes apply to every meeting of the series.</Text> : null}
      <MeetingDialogForm closeHref={closeHref} fields={{ op: 'updateMeetup', meetupId: m.id }} submit="Save">
        <Words title={m.title} description={m.description} />
        <DayTimeFields {...dayTimes(m)} />
        <TimeZoneSelect value={m.timeZone} />
        <JoinLink location={m.location} />
        <RepeatFields repeat={m.repeat} />
        {ended && !m.repeat ? <Replay id={m.replayVimeoId} /> : null}
      </MeetingDialogForm>
      <MeetingDialogForm
        closeHref={closeHref}
        inline
        variant="ghost"
        submit={m.repeat ? 'Delete all meetings' : 'Delete meeting'}
        done="Deleted"
        confirm={{ title: `Delete "${m.title}"?`, description: 'Its RSVPs are deleted too.', cancelLabel: 'Keep it' }}
        fields={{ op: 'deleteMeetup', meetupId: m.id }}
      />
    </Stack>
  );
}

const titleOf = (d: ClubDialog): string => (d.kind === 'add' ? 'New meeting' : d.kind === 'meeting' && d.meetup.repeat ? 'Edit series' : 'Edit meeting');

export function MeetingDialog({ dialog, timeZone, target, closeHref, seriesHref }: Props) {
  return (
    <RouteModal title={titleOf(dialog)} closeHref={closeHref}>
      {dialog.kind === 'add' ? (
        <MeetingDialogForm closeHref={closeHref} fields={{ op: 'createMeetup', ...target }} submit="Add meeting" done="Meeting added">
          <Words />
          <DayTimeFields date={dialog.date} {...NEW} />
          <TimeZoneSelect value={timeZone} />
          <JoinLink location={dialog.location} />
          <RepeatFields />
        </MeetingDialogForm>
      ) : dialog.kind === 'date' ? (
        <OneDate m={dialog.meeting} closeHref={closeHref} seriesHref={seriesHref} />
      ) : (
        <Whole m={dialog.meetup} ended={dialog.ended} closeHref={closeHref} />
      )}
    </RouteModal>
  );
}
