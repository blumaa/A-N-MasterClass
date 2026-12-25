// What a space offers, on its own page (G35): "Yours" (everything the person has here), then "Also
// available" (what they can still buy or join). Visitors see one list and Join free.
import { ProductCardGrid } from '@/components/ProductCard/ProductCard';
import { ProductTiles } from '@/components/ProductTiles/ProductTiles';
import { AppLink, ButtonLink } from '@/components/ui/links';
import { EmptyState, Heading, Stack, Text } from '@/components/ui/mds';
import { CatalogCards } from '@/features/platform/components/CatalogCards';
import { ProgramCards } from '@/features/programs/components/ProgramCards';
import { clubHref } from '@/features/clubs/paths';
import { coachingHref } from '@/features/coaching/paths';
import { communityHref } from '@/features/community/paths';
import { downloadHref } from '@/features/downloads/paths';
import { podcastHref } from '@/features/podcasts/paths';
import { platformJoinHref } from '@/lib/platformPaths';
import { openCommunityAt, settingsBillingHref, SPACE_OFFERS_ID } from '@/lib/routes';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
import type { SpaceOffersData } from './spaceOffersData';

export function SpaceOffers({ data }: { data: SpaceOffersData }) {
  const { yours, hasYours, available, signedIn } = data;
  if (!hasYours && available.length === 0) return <EmptyState title="Nothing here yet" description="New programs, coaching and clubs show up here." />;
  const title = hasYours ? 'Also available' : 'What you can join';
  return (
    <div id={SPACE_OFFERS_ID}>
      <Stack gap="section">
        {hasYours ? (
          <section aria-labelledby="space-yours">
            <Stack gap="base">
              <Heading level={2} id="space-yours" variant="title">
                Yours
              </Heading>
              <ProductCardGrid label="Yours">
                <ProgramCards items={yours.programs} imageSrc={siteImageSrc} headingLevel={3} />
                <ProductTiles kind="Community" products={yours.communities} href={communityHref} imageSrc={siteImageSrc} />
                <ProductTiles kind="Coaching" products={yours.coaching} href={coachingHref} imageSrc={siteImageSrc} />
                <ProductTiles kind="Podcast" products={yours.podcasts} href={podcastHref} imageSrc={siteImageSrc} />
                <ProductTiles kind="Download" products={yours.downloads} href={downloadHref} imageSrc={siteImageSrc} />
                <ProductTiles kind="Club" products={yours.clubs} href={clubHref} imageSrc={siteImageSrc} />
              </ProductCardGrid>
              <Text variant="note" tone="muted">
                To leave a club, open it and choose Leave club. To cancel a subscription, go to <AppLink href={settingsBillingHref}>Billing</AppLink>.
              </Text>
            </Stack>
          </section>
        ) : null}
        {available.length > 0 ? (
          <section aria-labelledby="space-available">
            <Stack gap="base">
              <Heading level={2} id="space-available" variant="title">
                {title}
              </Heading>
              <CatalogCards mixed label={title} items={available} />
            </Stack>
          </section>
        ) : null}
        {signedIn ? null : (
          <Stack gap="tight">
            <Text>A free account opens the community, free clubs and free programs.</Text>
            <div>
              <ButtonLink href={openCommunityAt(platformJoinHref)}>Join free</ButtonLink>
            </div>
          </Stack>
        )}
      </Stack>
    </div>
  );
}
