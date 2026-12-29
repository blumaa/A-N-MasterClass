// Shared body of the community home (first channel) and a channel route.
import { cache } from 'react';
import { notFound, redirect } from 'next/navigation';
import { EmptyState } from '@/components/ui/mds';
import { isHubSpace } from '@/config/platform';
import { lockedCopy } from '@/features/community/lockedCopy';
import { communityPage } from '@/features/community/api/feed';
import { readsAsVisitor, visitorCommunityPage } from '@/features/community/api/visitor';
import { ChannelChat } from '@/features/community/components/ChannelChat';
import { ChannelFeed } from '@/features/community/components/ChannelFeed';
import { CommunityFrame } from '@/features/community/components/CommunityFrame';
import { VisitorBanner } from '@/features/community/components/VisitorBanner';
import { channelHref, communityHref } from '@/features/community/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo, getServiceRepo } from '@/lib/data/getRepo';
import { signInFor } from '@/lib/routes';
import { liveTopic, typingTopic } from '@/lib/realtime/topics';
import { typingConfig } from '@/components/Typing/typingConfig';
import { chatAction } from '@/features/community/chatActions';
import { communityAction } from '@/app/[space]/communityActions';
import { facePhotos } from '@/app/[space]/facePhotos';
import { reportAction } from '@/app/[space]/reportActions';

// cache: generateMetadata and the page both load it (one set of queries per request).
export const loadChannel = cache(async (space: string, community: string, channelId: string | null) => {
  const viewer = await currentViewer(space);
  if (!viewer) return null;
  if (readsAsVisitor(viewer)) {
    const page = await visitorCommunityPage(getServiceRepo(), viewer, community, channelId);
    // Not public, or not there: same answer, so nothing leaks. Members come back here after sign-in.
    if (!page) redirect(signInFor(channelId ? channelHref(community, channelId) : communityHref(community)));
    return { page, viewer };
  }
  const page = await communityPage(getRepo(), viewer, community, channelId, new Date());
  return page ? { page, viewer } : null;
});

export async function ChannelPage({ space, community, channelId }: { space: string; community: string; channelId: string | null }) {
  const data = await loadChannel(space, community, channelId);
  if (!data) notFound();
  const { page, viewer } = data;
  if (page.kind === 'locked') {
    return <EmptyState title={page.community.title} description={lockedCopy(isHubSpace(viewer.space) ? viewer.space.name : null)} />;
  }
  const signedIn = viewer.profile !== null;
  const faces = await facePhotos(viewer, viewer.space.id);
  return (
    <CommunityFrame
      community={page.community}
      sections={page.sections}
      activeId={page.channel.id}
      signedIn={signedIn}
      live={[liveTopic.channel(page.channel.id)]}
      faces={faces}
      banner={signedIn ? null : <VisitorBanner path={channelHref(page.community.slug, page.channel.id)} />}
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
