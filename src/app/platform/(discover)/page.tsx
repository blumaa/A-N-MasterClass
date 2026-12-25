// Discover Kinbaku (platform home): every live space, its programs, coaching and clubs (community is free on /community, G29).
// Public; signed in (platform host session) it also shows what the person owns.
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Container, Heading, Stack, Text } from '@/components/ui/mds';
import { ButtonLink } from '@/components/ui/links';
import { PLATFORM_NAME } from '@/config/platform';
import { clubHref } from '@/features/clubs/paths';
import { coachingHref } from '@/features/coaching/paths';
import { discoverCatalog, type CatalogKind } from '@/features/platform/api/catalog';
import { Discover } from '@/features/platform/components/Discover';
import { programHref } from '@/features/programs/paths';
import { sessionProfileId } from '@/lib/auth/session';
import { getRepo } from '@/lib/data/getRepo';
import { platformAdminHref, platformSignInHref } from '@/lib/platformPaths';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
import { headersOrigin } from '@/lib/tenancy/origin';
import { platformAccount } from '../platformAccount';
import { PlatformHeader } from '../PlatformHeader';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: { absolute: PLATFORM_NAME },
  description: 'Programs, coaching and clubs from every Discover Kinbaku space.',
  robots: { index: true },
};

const MEMBER_PATHS: Record<CatalogKind, (slug: string) => string> = {
  program: programHref,
  coaching: coachingHref,
  club: clubHref,
};

export default async function DiscoverPage() {
  const profileId = await sessionProfileId();
  const [who, spaces] = await Promise.all([
    platformAccount(profileId),
    discoverCatalog(getRepo(), {
      platformOrigin: headersOrigin(await headers()),
      profileId,
      now: new Date(),
      memberPath: (kind, slug) => MEMBER_PATHS[kind](slug),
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
            <Discover spaces={spaces} signInHref={profileId ? undefined : platformSignInHref} />
          </Stack>
        </main>
      </Container>
    </>
  );
}
