// Top of a channel page: title, and the section (space) it belongs to when the nav has headings.
import { Heading, Stack, Text } from '@/components/ui/mds';
import type { Channel } from '@/lib/data/types';
import type { ChannelSection } from '../api/channelSections';

export function ChannelHeading({ channel, sections }: { channel: Channel; sections: readonly ChannelSection[] }) {
  const label = sections.find((s) => s.channels.some((c) => c.id === channel.id))?.label;
  return (
    <Stack gap="tight">
      <Heading level={1} variant="title">
        {channel.title}
      </Heading>
      {label ? <Text tone="muted">{label}</Text> : null}
    </Stack>
  );
}
