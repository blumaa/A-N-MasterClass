// Front page of an organization (G45): its live spaces with their programs, coaching and clubs. Same for
// everyone (G35); signed in, links hand the session over. One live space: its page is the front page.
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { Stack } from '@/components/ui/mds';
import { memberPath } from '@/app/catalogPaths';
import { discoverCatalog } from '@/features/platform/api/catalog';
import { Discover } from '@/features/platform/components/Discover';
import type { Viewer } from '@/lib/auth/viewer';
import { getRepo } from '@/lib/data/getRepo';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
import { requestPlatformOrigin } from '@/lib/tenancy/requestPlatformOrigin';

export async function FrontPage({ viewer: { space: hub, profile } }: { viewer: Viewer }) {
  const spaces = await discoverCatalog(getRepo(), {
    organizationId: hub.id,
    platformOrigin: await requestPlatformOrigin(),
    profileId: profile?.id ?? null,
    now: new Date(),
    memberPath,
    imageSrc: siteImageSrc,
  });
  if (spaces.length === 1) redirect(spaces[0]!.siteHref);
  return (
    <Stack gap="section">
      <PageHeader title={hub.name} description="Pick a space to see its programs, coaching and clubs." />
      <Discover spaces={spaces} />
    </Stack>
  );
}
