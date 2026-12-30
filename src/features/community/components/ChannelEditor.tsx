// Studio > community > channels: add, rename, privacy, read-only, members of private channels,
// channel moderators (G15), reorder, delete.
import type { ActionMenuItem } from '@/components/ActionMenu/ActionMenu';
import { DialogButton } from '@/components/Dialog/DialogButton';
import { StayOpen } from '@/components/Dialog/StayOpen';
import { RowSelect } from '@/components/fields/fields';
import { SubHead } from '@/components/SubHead/SubHead';
import { EmptyState, ListGroup, Stack } from '@/components/ui/mds';
import type { AccessGroup, Channel } from '@/lib/data/types';
import type { DirectoryEntry } from '../api/feed';
import { ChannelFields, ChannelRow } from './ChannelRow';
import { CommunityForm } from './CommunityForm';
import { PeoplePicker } from './PeoplePicker';

type PickerKind = 'members' | 'moderators';

const PICKERS = {
  members: { menu: 'Members', op: 'setChannelMember', list: 'Members of', empty: 'No members invited yet.', field: 'Invite member', add: 'Add member' },
  moderators: { menu: 'Moderators', op: 'setChannelModerator', list: 'Moderators of', empty: 'No moderators picked yet.', field: 'Pick moderator', add: 'Add moderator' },
} as const;

type PickerProps = { kind: PickerKind; channel: Channel; candidates: readonly DirectoryEntry[]; picked: readonly string[] };

/** Picked people of one channel (private members or moderators). */
function Picker({ kind, channel, candidates, picked }: PickerProps) {
  const { op, list, empty, field, add } = PICKERS[kind];
  return <PeoplePicker text={{ empty, field, add, list: `${list} ${channel.title}` }} base={{ op, channelId: channel.id }} candidates={candidates} picked={picked} />;
}

type Props = {
  communityId: string;
  channels: readonly Channel[];
  groups: readonly AccessGroup[];
  members: readonly DirectoryEntry[];
  channelMembers: Readonly<Record<string, string[]>>;
  /** Null when the viewer may not pick moderators. */
  channelModerators: Readonly<Record<string, string[]>> | null;
};

function NewGroup({ communityId, groups }: Pick<Props, 'communityId' | 'groups'>) {
  return (
    <DialogButton label="New group">
      <CommunityForm fields={{ op: 'createChannel', communityId }} submit="Create group" done="Group created">
        <ChannelFields withPrivacy />
        <RowSelect name="accessGroupId" label="Access level" value={groups.find((g) => g.isDefault)?.id ?? ''} options={groups} />
      </CommunityForm>
    </DialogButton>
  );
}

export function ChannelEditor({ communityId, channels, groups, members, channelMembers, channelModerators }: Props) {
  const groupTitle = new Map(groups.map((g) => [g.id, g.title]));
  const people = (channel: Channel): ActionMenuItem[] => {
    const isPrivate = channel.privacy === 'private';
    const picked = channelMembers[channel.id] ?? [];
    // A moderator must read the channel: in a private one, only its picked members.
    const readers = isPrivate ? members.filter((m) => picked.includes(m.id)) : members;
    const pick = (kind: PickerKind, candidates: readonly DirectoryEntry[], ids: readonly string[]): ActionMenuItem => ({
      label: PICKERS[kind].menu,
      title: `${PICKERS[kind].list} ${channel.title}`,
      dialog: (
        <StayOpen>
          <Picker kind={kind} channel={channel} candidates={candidates} picked={ids} />
        </StayOpen>
      ),
    });
    return [
      ...(isPrivate ? [pick('members', members, picked)] : []),
      ...(channelModerators ? [pick('moderators', readers, channelModerators[channel.id] ?? [])] : []),
    ];
  };
  const notes = (c: Channel) => [groupTitle.get(c.accessGroupId), c.privacy === 'private' ? 'Invited members only' : ''].filter((n): n is string => Boolean(n));
  return (
    <Stack gap="base">
      <SubHead title="Groups" action={<NewGroup communityId={communityId} groups={groups} />} />
      {channels.length === 0 ? (
        <EmptyState title="No groups yet" description="A group is a place for members to post and talk." />
      ) : (
        <ListGroup aria-label="Groups">
          {channels.map((c, i) => (
            <ChannelRow key={c.id} channel={c} withPrivacy notes={notes(c)} extra={people(c)} first={i === 0} last={i === channels.length - 1} />
          ))}
        </ListGroup>
      )}
    </Stack>
  );
}
