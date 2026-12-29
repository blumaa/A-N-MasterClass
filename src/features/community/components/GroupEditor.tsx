// Studio > community > access groups (Kajabi tiers: directory, DM, challenge, meetup and leaderboard toggles) and messaging settings.
// https://help.kajabi.com/en/articles/17174417-community-access-groups
import { ActionMenu, type ActionMenuItem } from '@/components/ActionMenu/ActionMenu';
import { DialogButton } from '@/components/Dialog/DialogButton';
import { SubHead } from '@/components/SubHead/SubHead';
import { Badge, Field, Input, ListGroup, ListItem, Stack } from '@/components/ui/mds';
import { GROUP_FEATURES, type AccessGroup, type CommunitySettings, type GroupFeature } from '@/lib/data/types';
import { editCommunityAction } from '../actions';
import { CommunityForm } from './CommunityForm';
import { YesNoSelect } from '@/components/fields/fields';

const FEATURE_LABELS: Record<GroupFeature, string> = {
  directory: 'Member directory',
  dms: 'Direct messages',
  challenges: 'Challenges',
  meetups: 'Meetups',
  leaderboard: 'Leaderboard',
};

const describe = (group: AccessGroup): string =>
  GROUP_FEATURES.filter((f) => group[f])
    .map((f) => FEATURE_LABELS[f])
    .join(' · ') || 'Groups only';

function EditForm({ group }: { group: AccessGroup }) {
  return (
    <CommunityForm fields={{ op: 'updateGroup', groupId: group.id }} submit="Save">
      <Field label="Access level title">
        <Input name="title" defaultValue={group.title} required />
      </Field>
      <YesNoSelect name="directory" label="Member directory" value={group.directory} yes="Shown" no="Hidden" />
      <YesNoSelect name="dms" label="Start direct messages" value={group.dms} yes="Allowed" no="Not allowed" />
      <YesNoSelect name="challenges" label="Challenges" value={group.challenges} yes="Shown" no="Hidden" />
      <YesNoSelect name="meetups" label="Meetups" value={group.meetups} yes="Shown" no="Hidden" />
      <YesNoSelect name="leaderboard" label="Leaderboard" value={group.leaderboard} yes="Shown" no="Hidden" />
    </CommunityForm>
  );
}

function GroupRow({ group }: { group: AccessGroup }) {
  const { id: groupId, title, isDefault } = group;
  const edit: ActionMenuItem = { label: 'Edit', title: `Edit ${title}`, dialog: <EditForm group={group} /> };
  const remove: ActionMenuItem = {
    label: 'Delete',
    fields: { op: 'deleteGroup', groupId },
    confirm: { title: `Delete access level "${title}"?` },
    done: 'Deleted',
  };
  return (
    <ListItem
      title={title}
      description={describe(group)}
      trailing={isDefault ? <Badge tone="neutral">Default</Badge> : undefined}
      actions={<ActionMenu label={`More for access level ${title}`} action={editCommunityAction} items={isDefault ? [edit] : [edit, remove]} />}
    />
  );
}

function NewAccessLevel({ communityId }: { communityId: string }) {
  return (
    <DialogButton label="New access level" variant="secondary">
      <CommunityForm fields={{ op: 'createGroup', communityId }} submit="Create access level" done="Access level created">
        <Field label="Access level title">
          <Input name="title" required />
        </Field>
      </CommunityForm>
    </DialogButton>
  );
}

type Props = { communityId: string; groups: readonly AccessGroup[]; settings: CommunitySettings };

export function GroupEditor({ communityId, groups, settings }: Props) {
  return (
    <Stack gap="base">
      <SubHead
        title="Access levels"
        description="Decides who sees a group and which features they get. Each group has one access level."
        action={<NewAccessLevel communityId={communityId} />}
      />
      <ListGroup aria-label="Access levels">
        {groups.map((g) => (
          <GroupRow key={g.id} group={g} />
        ))}
      </ListGroup>
      <SubHead title="Messaging" />
      <CommunityForm inline fields={{ op: 'saveSettings', communityId }} submit="Save messaging">
        <YesNoSelect name="dmsEnabled" label="Direct messages" value={settings.dmsEnabled} yes="On" no="Off" />
        <YesNoSelect name="founderDms" label="Members can message the admins" value={settings.founderDms} yes="Yes" no="No" />
      </CommunityForm>
    </Stack>
  );
}
