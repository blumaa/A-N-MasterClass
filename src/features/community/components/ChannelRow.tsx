// One group in the Studio: what it is, move it, and a menu to edit or delete it. Shared by both group lists.
import { ActionMenu, type ActionMenuItem } from '@/components/ActionMenu/ActionMenu';
import { ChoiceSelect, YesNoSelect } from '@/components/fields/fields';
import { MoveButtons } from '@/components/MoveButtons/MoveButtons';
import { Field, Inline, Input, ListItem } from '@/components/ui/mds';
import { CHANNEL_KINDS, CHANNEL_PRIVACIES, type Channel } from '@/lib/data/types';
import { editCommunityAction } from '../actions';
import { CommunityForm } from './CommunityForm';
import { KIND_LABELS, PRIVACY_LABELS } from './labels';

type FieldsProps = { channel?: Channel; /** A space's own groups have no privacy choice (G31). */ withPrivacy?: boolean };

/** Fields of a new group, or of `channel`. The type is fixed once made. */
export function ChannelFields({ channel, withPrivacy = false }: FieldsProps) {
  return (
    <>
      <Field label="Group title">
        <Input name="title" defaultValue={channel?.title} required />
      </Field>
      {channel ? null : <ChoiceSelect name="kind" label="Type" value="feed" options={CHANNEL_KINDS} labels={KIND_LABELS} />}
      {withPrivacy ? (
        <ChoiceSelect name="privacy" label="Who sees it" value={channel?.privacy ?? 'public'} options={CHANNEL_PRIVACIES} labels={PRIVACY_LABELS} />
      ) : null}
      <YesNoSelect name="readOnly" label="Who can write" value={channel?.readOnly ?? false} yes="Staff only" no="All who see it" />
    </>
  );
}

type Props = {
  channel: Channel;
  first: boolean;
  last: boolean;
  withPrivacy?: boolean;
  /** Shown after the type, e.g. the access level. */
  notes?: readonly string[];
  /** Menu items between Edit and Delete. */
  extra?: readonly ActionMenuItem[];
};

export function ChannelRow({ channel, first, last, withPrivacy, notes = [], extra = [] }: Props) {
  const { title } = channel;
  const id = { channelId: channel.id };
  const facts = [KIND_LABELS[channel.kind], ...notes, ...(channel.readOnly ? ['Only staff can write'] : [])];
  return (
    <ListItem
      title={title}
      description={facts.join(' · ')}
      actions={
        <Inline gap="tight">
          <MoveButtons form={CommunityForm} fields={{ op: 'moveChannel', ...id }} first={first} last={last} />
          <ActionMenu
            label={`More for ${title}`}
            action={editCommunityAction}
            items={[
              {
                label: 'Edit',
                title: `Edit ${title}`,
                dialog: (
                  <CommunityForm fields={{ op: 'updateChannel', ...id }} submit="Save">
                    <ChannelFields channel={channel} withPrivacy={withPrivacy} />
                  </CommunityForm>
                ),
              },
              ...extra,
              {
                label: 'Delete',
                fields: { op: 'deleteChannel', ...id },
                confirm: { title: `Delete group "${title}"?`, description: 'Everything in it is deleted too.' },
                done: 'Deleted',
              },
            ]}
          />
        </Inline>
      }
    />
  );
}
