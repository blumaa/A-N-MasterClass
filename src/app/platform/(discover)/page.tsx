// Discover Kinbaku (platform home): every live space, its programs, coaching and community.
// Public; signed in (platform host session) it also shows what the person owns.
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Container, Heading, Stack, Text } from '@/components/ui/mds';
import { ButtonLink } from '@/components/ui/links';
import { PLATFORM_NAME } from '@/config/platform';
import { coachingHref } from '@/features/coaching/paths';
import { communityHref } from '@/features/community/paths';
import { discoverCatalog, type CatalogKind } from '@/features/platform/api/catalog';
import { Discover } from '@/features/platform/components/Discover';
import { PLATFORM_ROLE_LABELS } from '@/features/platform/platformRoles';
import { programHref } from '@/features/programs/paths';
import { currentPlatformUser } from '@/lib/auth/currentViewer';
import { sessionProfileId } from '@/lib/auth/session';
import { getRepo } from '@/lib/data/getRepo';
import { platformAdminHref, platformSignInHref } from '@/lib/platformPaths';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
import { headersOrigin } from '@/lib/tenancy/origin';
import { PlatformHeader } from '../PlatformHeader';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: { absolute: PLATFORM_NAME },
  description: 'Programs, coaching and communities from every Discover Kinbaku space.',
  robots: { index: true },
};

const MEMBER_PATHS: Record<CatalogKind, (slug: string) => string> = {
  program: programHref,
  coaching: coachingHref,
  community: communityHref,
};

async function account(profileId: string | null) {
  if (!profileId) return null;
  const user = await currentPlatformUser();
  if (user) return { email: user.profile.email, roleLabel: PLATFORM_ROLE_LABELS[user.role] };
  const profile = await getRepo().profile(profileId);
  return profile ? { email: profile.email, roleLabel: null } : null;
}

export default async function DiscoverPage() {
  const profileId = await sessionProfileId();
  const [who, spaces] = await Promise.all([
    account(profileId),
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
              <Text tone="muted">Pick a space to see its programs, coaching and community.</Text>
            </Stack>
            <Discover spaces={spaces} signInHref={profileId ? undefined : platformSignInHref} />
          </Stack>
        </main>
      </Container>
    </>
  );
}
