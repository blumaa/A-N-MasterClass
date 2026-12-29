// Community shell (forum only, G30): channel nav beside the content; on phones the nav sits behind a
// "Groups" button. Title: Community, on every page of it. The frame owns the community realtime listener.
import type { ReactNode } from 'react';
import { Faces, type FaceMap } from '@/components/Face/Face';
import { LiveRefresh } from '@/components/LiveRefresh/LiveRefresh';
import { SectionLayout } from '@/components/SectionLayout/SectionLayout';
import { Heading, Stack } from '@/components/ui/mds';
import type { Product } from '@/lib/data/types';
import { liveTopic } from '@/lib/realtime/topics';
import type { ChannelSection } from '../api/channelSections';
import { ChannelNav } from './ChannelNav';
import styles from './community.module.css';

type Props = {
  community: Product;
  /** Channels the viewer reads, by access group. */
  sections: readonly ChannelSection[];
  /** The open channel's id. */
  activeId: string;
  /** Signed-out viewers get no realtime. */
  signedIn: boolean;
  /** Page realtime topics. Joined with the community topic in one listener, so one hint burst = one refresh. */
  live?: readonly string[];
  /** Photos of the people on the page (none for visitors). */
  faces?: FaceMap;
  /** Above the content, e.g. the visitor's invitation to join. */
  banner?: ReactNode;
  children: ReactNode;
};

const NONE: readonly string[] = [];
const NO_FACES: FaceMap = {};

export function CommunityFrame({ community, sections, activeId, signedIn, live = NONE, faces = NO_FACES, banner = null, children }: Props) {
  return (
    <Stack gap="base">
      <Heading level={1} variant="display">
        Community
      </Heading>
      <SectionLayout label="Groups" nav={<ChannelNav title={community.title} community={community.slug} sections={sections} activeId={activeId} />}>
        {signedIn ? <LiveRefresh topics={[liveTopic.community(community.id), ...live]} /> : null}
        <Faces photos={faces}>
          <div className={styles.page}>
            {banner}
            {children}
          </div>
        </Faces>
      </SectionLayout>
    </Stack>
  );
}
