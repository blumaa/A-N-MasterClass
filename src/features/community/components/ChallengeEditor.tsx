// Studio > community > challenges: create, edit, delete. Times are typed in a chosen zone
// (UTC by default, the zone members see them in) and stored as UTC instants.
import { ActionMenu } from '@/components/ActionMenu/ActionMenu';
import { DialogButton } from '@/components/Dialog/DialogButton';
import { SubHead } from '@/components/SubHead/SubHead';
import { EmptyState, Field, Input, ListGroup, ListItem, Stack, Textarea } from '@/components/ui/mds';
import type { AccessGroup, Challenge } from '@/lib/data/types';
import { formatInZone } from '@/lib/format/date';
import { editEventsAction } from '../eventsActions';
import { EventsForm } from './EventsForm';
import { RowSelect, YesNoSelect } from '@/components/fields/fields';
import { TimeFields } from '@/components/fields/TimeFields';

const SHOWN_IN = 'UTC';

function Details({ c }: { c?: Challenge }) {
  return (
    <>
      <Field label="Title">
        <Input name="title" defaultValue={c?.title} required />
      </Field>
      <Field label="Description">
        <Textarea name="description" defaultValue={c?.description} rows={3} />
      </Field>
      <Field label="Prize">
        <Input name="prize" defaultValue={c?.prize ?? ''} />
      </Field>
      <TimeFields timeZone={SHOWN_IN} startsAt={c?.startsAt} endsAt={c?.endsAt} />
      <YesNoSelect name="showBeforeStart" label="Before it starts" value={c?.showBeforeStart ?? false} yes="Shown" no="Hidden" />
    </>
  );
}

type Row = Challenge & { entryCount: number };
type Props = { communityId: string; groups: readonly AccessGroup[]; challenges: readonly Row[] };

const entries = (n: number) => (n === 1 ? '1 entry' : `${n} entries`);

function ChallengeRow({ c }: { c: Row }) {
  return (
    <ListItem
      title={c.title}
      description={`${formatInZone(c.startsAt, SHOWN_IN)} – ${formatInZone(c.endsAt, SHOWN_IN)} · ${entries(c.entryCount)}`}
      actions={
        <ActionMenu
          label={`More for ${c.title}`}
          action={editEventsAction}
          items={[
            {
              label: 'Edit',
              title: `Edit ${c.title}`,
              dialog: (
                <EventsForm fields={{ op: 'updateChallenge', challengeId: c.id }} submit="Save">
                  <Details c={c} />
                </EventsForm>
              ),
            },
            {
              label: 'Delete',
              fields: { op: 'deleteChallenge', challengeId: c.id },
              confirm: { title: `Delete challenge "${c.title}"?`, description: 'Its entries are deleted too.' },
              done: 'Deleted',
            },
          ]}
        />
      }
    />
  );
}

export function ChallengeEditor({ communityId, groups, challenges }: Props) {
  return (
    <Stack gap="base">
      <SubHead
        title="Challenges"
        description="Members with the access level enter once while it runs. Times show in UTC."
        action={
          <DialogButton label="New challenge">
            <EventsForm fields={{ op: 'createChallenge', communityId }} submit="Create challenge" done="Challenge created">
              <RowSelect name="accessGroupId" label="Access level" value={groups[0]?.id ?? ''} options={groups} />
              <Details />
            </EventsForm>
          </DialogButton>
        }
      />
      {challenges.length === 0 ? (
        <EmptyState title="No challenges yet" />
      ) : (
        <ListGroup aria-label="Challenges">
          {challenges.map((c) => (
            <ChallengeRow key={c.id} c={c} />
          ))}
        </ListGroup>
      )}
    </Stack>
  );
}
