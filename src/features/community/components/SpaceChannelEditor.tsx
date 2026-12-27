// Studio of a space (G31): its private channels inside the community of its organization.
// The space group decides who sees them (buyers + staff), so no privacy or group pickers here.
import { MoveButtons } from '@/components/MoveButtons/MoveButtons';
import { ChoiceSelect, YesNoSelect } from '@/components/fields/fields';
import { Badge, Field, Heading, Input, Stack, Text } from '@/components/ui/mds';
import { CHANNEL_KINDS, type Channel } from '@/lib/data/types';
import { CommunityForm } from './CommunityForm';
import { KIND_LABELS } from './labels';
import styles from './community.module.css';

function ChannelForm({ channel }: { channel: Channel }) {
  return (
    <CommunityForm inline fields={{ op: 'updateChannel', channelId: channel.id }} submit="Save">
      <Field label="Group title">
        <Input name="title" defaultValue={channel.title} required />
      </Field>
      <YesNoSelect name="readOnly" label="Who can write" value={channel.readOnly} yes="Staff only" no="All who see it" />
    </CommunityForm>
  );
}

function ChannelRow({ channel, first, last }: { channel: Channel; first: boolean; last: boolean }) {
  const id = { channelId: channel.id };
  return (
    <li className={styles.channelRow}>
      <Stack gap="tight">
        <div className={styles.rowActions}>
          <Badge tone="neutral">{KIND_LABELS[channel.kind]}</Badge>
        </div>
        <ChannelForm channel={channel} />
      </Stack>
      <div className={styles.rowActions}>
        <MoveButtons form={CommunityForm} fields={{ op: 'moveChannel', ...id }} first={first} last={last} />
        <CommunityForm
          inline
          variant="ghost"
          submit="Delete"
          confirm={{ title: `Delete group "${channel.title}"?`, description: 'Everything in it is deleted too.' }}
          fields={{ op: 'deleteChannel', ...id }}
        />
      </div>
    </li>
  );
}

export function SpaceChannelEditor({ channels, organization }: { channels: readonly Channel[]; organization: string }) {
  return (
    <Stack gap="base">
      <Heading level={2} variant="subtitle">
        Private groups
      </Heading>
      <Text tone="muted">{`These groups live inside the ${organization} community. Only your customers and your staff see them.`}</Text>
      {channels.length === 0 ? (
        <Text tone="muted">No private groups yet.</Text>
      ) : (
        <ul aria-label="Groups" className={styles.rows}>
          {channels.map((c, i) => (
            <ChannelRow key={c.id} channel={c} first={i === 0} last={i === channels.length - 1} />
          ))}
        </ul>
      )}
      <CommunityForm inline fields={{ op: 'createSpaceChannel' }} submit="Add group">
        <Field label="New group title">
          <Input name="title" required />
        </Field>
        <ChoiceSelect name="kind" label="Type" value="feed" options={CHANNEL_KINDS} labels={KIND_LABELS} />
        <YesNoSelect name="readOnly" label="Who can write" value={false} yes="Staff only" no="All who see it" />
      </CommunityForm>
    </Stack>
  );
}
