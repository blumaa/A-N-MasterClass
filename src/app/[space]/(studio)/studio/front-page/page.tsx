// Studio of a space > Front page (G48): its part of the front page of its organization.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AppLink } from '@/components/ui/links';
import { Stack, Text } from '@/components/ui/mds';
import { ownFrontPage } from '@/features/platform/api/ownFrontPage';
import { OwnFrontPage } from '@/features/platform/components/OwnFrontPage';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { openCommunityAt, studioHref } from '@/lib/routes';
import { sharedAddress } from '@/lib/tenancy/sharedAddress';
import { SectionHead } from '../SectionHead';

export const metadata: Metadata = { title: 'Front page' };

export default async function StudioFrontPage({ params }: PageProps<'/[space]/studio/front-page'>) {
  const viewer = await currentViewer((await params).space);
  const data = await ownFrontPage(getRepo(), viewer);
  if (!viewer || !data) notFound();
  return (
    <Stack gap="loose">
      <SectionHead section="Space page" viewer={viewer} />
      <Text tone="secondary">
        How your space shows on the front page it shares with other spaces.
        {/* On one address with its organization (G55) there is no second Studio. */}
        {(await sharedAddress()) ? null : (
          <>
            {' '}
            Name, logo and colours of that page: <AppLink href={openCommunityAt(studioHref)}>shared Studio</AppLink>.
          </>
        )}
      </Text>
      <OwnFrontPage {...data} />
    </Stack>
  );
}
