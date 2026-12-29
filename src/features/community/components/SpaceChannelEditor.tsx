// Studio of a space (G31): its private channels inside the community of its organization.
// The space group decides who sees them (buyers + staff), so no privacy or group pickers here.
import { DialogButton } from '@/components/Dialog/DialogButton';
import { SubHead } from '@/components/SubHead/SubHead';
import { EmptyState, ListGroup, Stack } from '@/components/ui/mds';
import type { Channel } from '@/lib/data/types';
import { ChannelFields, ChannelRow } from './ChannelRow';
import { CommunityForm } from './CommunityForm';

function NewGroup() {
  return (
    <DialogButton label="New group">
      <CommunityForm fields={{ op: 'createSpaceChannel' }} submit="Create group" done="Group created">
        <ChannelFields />
      </CommunityForm>
    </DialogButton>
  );
}

export function SpaceChannelEditor({ channels, organization }: { channels: readonly Channel[]; organization: string }) {
  return (
    <Stack gap="base">
      <SubHead
        title="Private groups"
        description={`These groups live inside the ${organization} community. Only your customers and your staff see them.`}
        action={<NewGroup />}
      />
      {channels.length === 0 ? (
        <EmptyState title="No private groups yet" description="A group is a place for your customers to post and talk." />
      ) : (
        <ListGroup aria-label="Groups">
          {channels.map((c, i) => (
            <ChannelRow key={c.id} channel={c} first={i === 0} last={i === channels.length - 1} />
          ))}
        </ListGroup>
      )}
    </Stack>
  );
}
