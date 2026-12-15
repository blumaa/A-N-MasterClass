// Community shell (forum only, G30): channel nav beside the content; on phones the nav sits behind a
// button named after the community. The frame owns the community realtime listener.
import type { ReactNode } from 'react';
import { LiveRefresh } from '@/components/LiveRefresh/LiveRefresh';
import { SectionLayout } from '@/components/SectionLayout/SectionLayout';
import type { Channel, Product } from '@/lib/data/types';
import { liveTopic } from '@/lib/realtime/topics';
import { ChannelNav } from './ChannelNav';

type Props = {
  community: Product;
  channels: Channel[];
  /** The open channel's id. */
  activeId: string;
  /** Signed-out viewers get no realtime. */
  signedIn: boolean;
  /** Page realtime topics. Joined with the community topic in one listener, so one hint burst = one refresh. */
  live?: readonly string[];
  children: ReactNode;
};

const NONE: readonly string[] = [];

export function CommunityFrame({ community, channels, activeId, signedIn, live = NONE, children }: Props) {
  return (
    <SectionLayout label={community.title} nav={<ChannelNav title={community.title} community={community.slug} channels={channels} activeId={activeId} />}>
      {signedIn ? <LiveRefresh topics={[liveTopic.community(community.id), ...live]} /> : null}
      {children}
    </SectionLayout>
  );
}
