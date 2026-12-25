// Student library: one card grid (Kajabi-style) of every product the viewer holds, programs first
// (progress + Continue), each card named with its kind. Below: what they can still buy or join here.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductCardGrid } from '@/components/ProductCard/ProductCard';
import { ProductTiles } from '@/components/ProductTiles/ProductTiles';
import { AppLink } from '@/components/ui/links';
import { EmptyState, Heading, Stack, Text } from '@/components/ui/mds';
import { myClubs } from '@/features/clubs/api/member';
import { clubHref } from '@/features/clubs/paths';
import { myCoaching } from '@/features/coaching/api/booking';
import { coachingHref } from '@/features/coaching/paths';
import { myCommunities } from '@/features/community/api/feed';
import { communityHref } from '@/features/community/paths';
import { myDownloads } from '@/features/downloads/api/files';
import { downloadHref } from '@/features/downloads/paths';
import { availableHere } from '@/features/platform/api/catalog';
import { CatalogCards } from '@/features/platform/components/CatalogCards';
import { myPodcasts } from '@/features/podcasts/api/listen';
import { podcastHref } from '@/features/podcasts/paths';
import { library } from '@/features/programs/api/library';
import { ProgramCards } from '@/features/programs/components/LibraryList';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { settingsBillingHref } from '@/lib/routes';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
import { memberPath } from '@/app/catalogPaths';

export const metadata: Metadata = { title: 'Library' };

export default async function LibraryPage({ params }: PageProps<'/[space]/library'>) {
  const viewer = await currentViewer((await params).space);
  if (!viewer) notFound();
  const repo = getRepo();
  const now = new Date();
  const [programs, communities, coaching, podcasts, downloads, clubs, catalog] = await Promise.all([
    library(repo, viewer, now),
    myCommunities(repo, viewer, now),
    myCoaching(repo, viewer, now),
    myPodcasts(repo, viewer, now),
    myDownloads(repo, viewer, now),
    myClubs(repo, viewer),
    availableHere(repo, viewer.space, { profileId: viewer.profile?.id ?? null, now, memberPath, imageSrc: siteImageSrc }),
  ]);
  const items = programs.filter((p) => p.hasAccess);
  // Editors open every program without a grant: those are theirs already, not for sale to them.
  const open = new Set(items.map((i) => i.program.id));
  const available = catalog.filter((i) => !open.has(i.id));
  const empty = [items, communities, coaching, podcasts, downloads, clubs].every((list) => list.length === 0);
  return (
    <Stack gap="section">
      <Heading level={1} variant="title">
        Library
      </Heading>
      {empty ? (
        <EmptyState title="Nothing here yet" description={available.length > 0 ? 'Pick something below to start.' : 'Products you join show up here.'} />
      ) : (
        <ProductCardGrid label="Your products">
          <ProgramCards items={items} imageSrc={siteImageSrc} />
          <ProductTiles kind="Community" products={communities} href={communityHref} imageSrc={siteImageSrc} />
          <ProductTiles kind="Coaching" products={coaching} href={coachingHref} imageSrc={siteImageSrc} />
          <ProductTiles kind="Podcast" products={podcasts} href={podcastHref} imageSrc={siteImageSrc} />
          <ProductTiles kind="Download" products={downloads} href={downloadHref} imageSrc={siteImageSrc} />
          <ProductTiles kind="Club" products={clubs} href={clubHref} imageSrc={siteImageSrc} />
        </ProductCardGrid>
      )}
      {available.length > 0 ? (
        <section aria-labelledby="library-available">
          <Stack gap="base">
            <Heading level={2} id="library-available" variant="subtitle">
              Available here
            </Heading>
            <CatalogCards mixed label="Available here" items={available} />
          </Stack>
        </section>
      ) : null}
      <Text variant="note" tone="muted">
        To leave a club, open it and choose Leave club. To cancel a subscription, go to <AppLink href={settingsBillingHref}>Billing</AppLink>.
      </Text>
    </Stack>
  );
}
