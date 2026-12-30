// Studio > Community groups. Hub space: the organization's community. Any other space: its private channels inside it (G31).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { Stack } from '@/components/ui/mds';
import { isHubSpace } from '@/config/platform';
import { studioCommunities, studioSpaceChannels } from '@/features/community/api/studio';
import { CommunityList } from '@/features/community/components/CommunityList';
import { SpaceChannelEditor } from '@/features/community/components/SpaceChannelEditor';
import { currentViewer } from '@/lib/auth/currentViewer';
import { siteViewers } from '@/lib/auth/siteViewers';
import { getRepo } from '@/lib/data/getRepo';

export const metadata: Metadata = { title: 'Community groups' };

export default async function StudioCommunitiesPage({ params }: PageProps<'/[space]/studio/communities'>) {
  const viewer = await currentViewer((await params).space);
  if (!viewer) notFound();
  const repo = getRepo();
  // One address (G55): the organization's groups show here too.
  const [site, shared] = await siteViewers(viewer);
  const hub = shared ?? (isHubSpace(site.space) ? site : null);
  const [communities, space, organization] = await Promise.all([
    hub ? studioCommunities(repo, hub) : null,
    hub === site ? null : studioSpaceChannels(repo, site),
    repo.spaceById(viewer.space.organizationId),
  ]);
  if (!communities && !space) notFound();
  return (
    <Stack gap="loose">
      <PageHeader title="Community groups" />
      {communities ? <CommunityList communities={communities} /> : null}
      {space ? <SpaceChannelEditor channels={space.channels} organization={(organization ?? viewer.space).name} /> : null}
    </Stack>
  );
}
