// Discover Kinbaku (platform home): every live space, its programs, coaching and clubs (community is free on /community, G29).
// Public and the same for everyone (G35); signed in, links hand the session over.
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Container, Heading, Stack, Text } from '@/components/ui/mds';
import { ButtonLink } from '@/components/ui/links';
import { HUB_SLUG, PLATFORM_NAME } from '@/config/platform';
import { discoverCatalog } from '@/features/platform/api/catalog';
import { Discover } from '@/features/platform/components/Discover';
import { sessionProfileId } from '@/lib/auth/session';
import { getRepo } from '@/lib/data/getRepo';
import { platformAdminHref } from '@/lib/platformPaths';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
import { headersOrigin } from '@/lib/tenancy/origin';
import { memberPath } from '../../catalogPaths';
import { platformAccount } from '../platformAccount';
import { PlatformHeader } from '../PlatformHeader';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: { absolute: PLATFORM_NAME },
  description: 'Programs, coaching and clubs from every Discover Kinbaku space.',
  robots: { index: true },
};

export default async function DiscoverPage() {
  const profileId = await sessionProfileId();
  const repo = getRepo();
  const hub = (await repo.spaceBySlug(HUB_SLUG))!;
  const [who, spaces] = await Promise.all([
    platformAccount(profileId),
    discoverCatalog(repo, {
      organizationId: hub.id,
      platformOrigin: headersOrigin(await headers()),
      profileId,
      now: new Date(),
      memberPath,
      imageSrc: siteImageSrc,
    }),
  ]);
  return (
    <>
      <PlatformHeader account={who}>
        {who?.roleLabel ? (
          <ButtonLink href={platformAdminHref} variant="ghost" size="sm">
            Admin
          </ButtonLink>
        ) : null}
      </PlatformHeader>
      <Container width="wide">
        <main className={styles.main}>
          <Stack gap="section">
            <Stack gap="tight">
              <Heading level={1}>{PLATFORM_NAME}</Heading>
              <Text tone="muted">Pick a space to see its programs, coaching and clubs.</Text>
            </Stack>
            <Discover spaces={spaces} />
          </Stack>
        </main>
      </Container>
    </>
  );
}
