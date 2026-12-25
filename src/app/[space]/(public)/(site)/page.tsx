// Space page (G35): what this space is (its published home page, G11) and what it offers. People who
// have something here see that first.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Heading, Stack } from '@/components/ui/mds';
import { loadHome } from '@/features/site/api/load';
import { PublicPageView } from '@/features/site/components/PublicPageView';
import { pageMetadata } from '@/features/site/metadata';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { spaceOffersData } from './spaceOffersData';
import styles from './page.module.css';
import { SpaceOffers } from './SpaceOffers';

type Props = PageProps<'/[space]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const home = await loadHome((await params).space);
  return home ? pageMetadata(home.page) : {};
}

export default async function SpaceHome({ params }: Props) {
  const { space } = await params;
  const [home, viewer] = await Promise.all([loadHome(space), currentViewer(space)]);
  if (!viewer) notFound();
  const data = await spaceOffersData(getRepo(), viewer, new Date());
  const offers = <SpaceOffers data={data} />;
  if (!home) {
    return (
      <Stack gap="loose">
        <Heading level={1} variant="display">
          {viewer.space.name}
        </Heading>
        {offers}
      </Stack>
    );
  }
  const page = <PublicPageView page={home.page} sections={home.sections} refs={home.refs} />;
  return data.hasYours ? (
    <>
      <div className={styles.before}>{offers}</div>
      {page}
    </>
  ) : (
    <>
      {page}
      <div className={styles.after}>{offers}</div>
    </>
  );
}
