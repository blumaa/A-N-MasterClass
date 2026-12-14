// Shared body of the community home (first channel) and a channel route.
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { EmptyState } from '@/components/ui/mds';
import { isHubSpace } from '@/config/platform';
import { lockedCopy } from '@/features/community/lockedCopy';
import { communityNav } from '@/features/community/api/nav';
import { communityPage } from '@/features/community/api/feed';
import { ChannelChat } from '@/features/community/components/ChannelChat';
import { ChannelFeed } from '@/features/community/components/ChannelFeed';
import { CommunityFrame } from '@/features/community/components/CommunityFrame';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { liveTopic, typingTopic } from '@/lib/realtime/topics';
import { typingConfig } from '@/components/Typing/typingConfig';
import { chatAction } from '@/features/community/chatActions';
import { communityAction } from '@/app/[space]/communityActions';
import { reportAction } from '@/app/[space]/reportActions';

// cache: generateMetadata and the page both load it (one set of queries per request).
export const loadChannel = cache(async (space: string, community: string, channelId: string | null) => {
  const viewer = await currentViewer(space);
  if (!viewer) return null;
  const page = await communityPage(getRepo(), viewer, community, channelId, new Date());
  return page ? { page, viewer } : null;
});

export async function ChannelPage({ space, community, channelId }: { space: string; community: string; channelId: string | null }) {
  const data = await loadChannel(space, community, channelId);
  if (!data) notFound();
  const { page, viewer } = data;
  if (page.kind === 'locked') {
    return <EmptyState title={page.community.title} description={lockedCopy(isHubSpace(viewer.space))} />;
  }
  const signedIn = viewer.profile !== null;
  const nav = await communityNav(getRepo(), viewer, page.community, page.access, new Date());
  return (
    <CommunityFrame
      community={page.community}
      channels={page.channels}
      activeId={page.channel.id}
      extras={nav}
      live={signedIn ? [liveTopic.channel(page.channel.id)] : []}
    >
      {page.channel.kind === 'chat' ? (
        <ChannelChat
          page={page}
          action={chatAction}
          report={reportAction}
          signedIn={signedIn}
          typing={typingConfig(typingTopic.channel(page.channel.id), viewer.profile?.id ?? null, page.members)}
        />
      ) : (
        <ChannelFeed page={page} action={communityAction} report={reportAction} signedIn={signedIn} />
      )}
    </CommunityFrame>
  );
}
