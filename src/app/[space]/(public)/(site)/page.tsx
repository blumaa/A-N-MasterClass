// Front page of an organization (its hub, G45), or the space page (G35): what this space is (its published home page, G11) and what it offers. People who
// have something here see that first.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Heading, Stack } from '@/components/ui/mds';
import { isHubSpace } from '@/config/platform';
import { loadHome } from '@/features/site/api/load';
import { PublicPageView } from '@/features/site/components/PublicPageView';
import { pageMetadata } from '@/features/site/metadata';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { FrontPage } from './FrontPage';
import { spaceOffersData } from './spaceOffersData';
import styles from './page.module.css';
import { SpaceOffers } from './SpaceOffers';

type Props = PageProps<'/[space]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { space } = await params;
  const [home, viewer] = await Promise.all([loadHome(space), currentViewer(space)]);
  if (viewer && isHubSpace(viewer.space)) {
    const { name } = viewer.space;
    return { title: { absolute: name }, description: `Programs, coaching and clubs from ${name}.` };
  }
  return home ? pageMetadata(home.page) : {};
}

export default async function SpaceHome({ params }: Props) {
  const { space } = await params;
  const [home, viewer] = await Promise.all([loadHome(space), currentViewer(space)]);
  if (!viewer) notFound();
  if (isHubSpace(viewer.space)) return <FrontPage viewer={viewer} />;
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
