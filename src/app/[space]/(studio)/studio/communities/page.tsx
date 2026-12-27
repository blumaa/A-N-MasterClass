// Studio > Community groups. Hub space: the organization's community. Any other space: its private channels inside it (G31).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Heading, Stack } from '@/components/ui/mds';
import { isHubSpace } from '@/config/platform';
import { studioCommunities, studioSpaceChannels } from '@/features/community/api/studio';
import { CommunityList } from '@/features/community/components/CommunityList';
import { SpaceChannelEditor } from '@/features/community/components/SpaceChannelEditor';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

export const metadata: Metadata = { title: 'Community groups' };

export default async function StudioCommunitiesPage({ params }: PageProps<'/[space]/studio/communities'>) {
  const viewer = await currentViewer((await params).space);
  if (!viewer) notFound();
  const repo = getRepo();
  const hub = isHubSpace(viewer.space);
  const [communities, space, organization] = await Promise.all([
    hub ? studioCommunities(repo, viewer) : null,
    hub ? null : studioSpaceChannels(repo, viewer),
    repo.spaceById(viewer.space.organizationId),
  ]);
  if (!communities && !space) notFound();
  return (
    <Stack gap="loose">
      <Heading level={1} variant="title">
        Community groups
      </Heading>
      {communities ? <CommunityList communities={communities} /> : null}
      {space ? <SpaceChannelEditor channels={space.channels} organization={(organization ?? viewer.space).name} /> : null}
    </Stack>
  );
}
