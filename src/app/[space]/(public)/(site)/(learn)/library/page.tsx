// Student library: one card grid (Kajabi-style) of every product the viewer holds.
// Programs first (progress + Continue), each card named with its kind.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductCardGrid } from '@/components/ProductCard/ProductCard';
import { ProductTiles } from '@/components/ProductTiles/ProductTiles';
import { EmptyState, Heading, Stack } from '@/components/ui/mds';
import { myClubs } from '@/features/clubs/api/member';
import { clubHref } from '@/features/clubs/paths';
import { myCoaching } from '@/features/coaching/api/booking';
import { coachingHref } from '@/features/coaching/paths';
import { myCommunities } from '@/features/community/api/feed';
import { communityHref } from '@/features/community/paths';
import { myDownloads } from '@/features/downloads/api/files';
import { downloadHref } from '@/features/downloads/paths';
import { myPodcasts } from '@/features/podcasts/api/listen';
import { podcastHref } from '@/features/podcasts/paths';
import { library } from '@/features/programs/api/library';
import { ProgramCards } from '@/features/programs/components/LibraryList';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';

export const metadata: Metadata = { title: 'Library' };

export default async function LibraryPage({ params }: PageProps<'/[space]/library'>) {
  const viewer = await currentViewer((await params).space);
  if (!viewer) notFound();
  const repo = getRepo();
  const now = new Date();
  const [items, communities, coaching, podcasts, downloads, clubs] = await Promise.all([
    library(repo, viewer, now),
    myCommunities(repo, viewer, now),
    myCoaching(repo, viewer, now),
    myPodcasts(repo, viewer, now),
    myDownloads(repo, viewer, now),
    myClubs(repo, viewer),
  ]);
  const empty = [items, communities, coaching, podcasts, downloads, clubs].every((list) => list.length === 0);
  return (
    <Stack gap="loose">
      <Heading level={1} variant="title">
        Library
      </Heading>
      {empty ? (
        <EmptyState title="Nothing here yet" description="Products you join show up here." />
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
    </Stack>
  );
}
