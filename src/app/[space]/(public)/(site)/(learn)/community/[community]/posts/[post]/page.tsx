// One post with its comment thread.
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { BackLink } from '@/components/ui/links';
import { Stack } from '@/components/ui/mds';
import { postPage } from '@/features/community/api/feed';
import { readsAsVisitor, visitorPostPage } from '@/features/community/api/visitor';
import { CommentThread } from '@/features/community/components/CommentThread';
import { CommunityFrame } from '@/features/community/components/CommunityFrame';
import { PostCard } from '@/features/community/components/PostCard';
import { VisitorBanner } from '@/features/community/components/VisitorBanner';
import { channelHref, communityHref, postHref } from '@/features/community/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo, getServiceRepo } from '@/lib/data/getRepo';
import { platformSignInFor } from '@/lib/platformPaths';
import { liveTopic } from '@/lib/realtime/topics';
import { communityAction } from '@/app/[space]/communityActions';
import { facePhotos } from '@/app/[space]/facePhotos';
import { reportAction } from '@/app/[space]/reportActions';

type Props = PageProps<'/[space]/community/[community]/posts/[post]'>;

async function load(params: Props['params']) {
  const { space, community, post } = await params;
  return loadBy(space, community, post);
}

// cache: generateMetadata and the page both load it (one set of queries per request).
const loadBy = cache(async (space: string, community: string, post: string) => {
  const viewer = await currentViewer(space);
  if (!viewer) return null;
  if (readsAsVisitor(viewer)) {
    const page = await visitorPostPage(getServiceRepo(), viewer, community, post);
    // Not public, or not there: same answer (see ChannelPage).
    if (!page) redirect(platformSignInFor(postHref(community, post)));
    return { page, viewer };
  }
  const page = await postPage(getRepo(), viewer, community, post, new Date());
  return page ? { page, viewer } : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(params);
  return data ? { title: `${data.page.post.author.name} · ${data.page.community.title}` } : {};
}

export default async function PostRoute({ params }: Props) {
  const data = await load(params);
  if (!data) notFound();
  const { page, viewer } = data;
  const { community, rules, sections, channel, post, open, comments, members } = page;
  const signedIn = viewer.profile !== null;
  return (
    <CommunityFrame
      community={community}
      sections={sections}
      activeId={channel.id}
      signedIn={signedIn}
      live={[liveTopic.post(post.id)]}
      faces={await facePhotos(viewer, viewer.space.id)}
      banner={signedIn ? null : <VisitorBanner path={postHref(community.slug, post.id)} />}
    >
      <BackLink href={channelHref(community.slug, channel.id)}>{channel.title}</BackLink>
      <Stack gap="loose">
        <PostCard
          post={post}
          action={communityAction}
          href={null}
          moderate={rules.moderatePosts}
          signedIn={signedIn}
          report={reportAction}
          afterDelete={communityHref(community.slug)}
          addPhotos={post.mine && rules.post}
        />
        <CommentThread
          action={communityAction}
          target={{ type: 'post', id: post.id }}
          comments={comments}
          members={members}
          canComment={signedIn}
          closed={!open}
          moderate={rules.moderateComments}
          report={reportAction}
        />
      </Stack>
    </CommunityFrame>
  );
}
