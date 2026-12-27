// Home, list view (G35): the signed-in start page over all spaces.
import type { Metadata } from 'next';
import { memberPath } from '@/app/catalogPaths';
import { clubHref } from '@/features/clubs/paths';
import { coachingHref } from '@/features/coaching/paths';
import { privateGroups } from '@/features/community/api/groups';
import { communityIndexHref } from '@/features/community/paths';
import { availableIn } from '@/features/platform/api/catalog';
import { Home } from '@/features/platform/components/Home';
import { ProgramCards } from '@/features/programs/components/ProgramCards';
import { getRepo } from '@/lib/data/getRepo';
import { homePath, openSpaceHref } from '@/lib/organizationPaths';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
import { currentViewerZone } from '@/lib/time/currentViewerZone';
import { homeDates } from './dates';
import { HomePage } from './HomePage';
import { loadHome } from './loadHome';
import { homePrograms } from './programs';

export const metadata: Metadata = { title: 'Home' };

const MEMBER_PATHS = { coaching: coachingHref, club: clubHref };

export default async function HomeRoute({ params }: PageProps<'/[space]/home'>) {
  const { space } = await params;
  const [{ viewer, profileId, things, now }, viewerZone] = await Promise.all([loadHome(space, homePath), currentViewerZone()]);
  const repo = getRepo();
  const [dates, programs, groups, more] = await Promise.all([
    homeDates(repo, viewer, things, null, now),
    homePrograms(repo, viewer, things.products.program, now),
    privateGroups(repo, viewer, now),
    availableIn(repo, things.spaces.map((s) => s.space), { profileId, now, memberPath, imageSrc: siteImageSrc }),
  ]);
  return (
    <HomePage current={homePath}>
      <Home
        things={things}
        dates={dates}
        viewerZone={viewerZone}
        programs={
          programs.length === 0
            ? null
            : programs.map(({ space, item }) => (
                <ProgramCards
                  key={item.program.id}
                  items={[item]}
                  imageSrc={siteImageSrc}
                  headingLevel={3}
                  subtitle={space.name}
                  linkTo={(path) => openSpaceHref(space.slug, path)}
                />
              ))
        }
        groups={groups}
        more={more}
        communityHref={communityIndexHref}
        memberPath={MEMBER_PATHS}
        imageSrc={siteImageSrc}
      />
    </HomePage>
  );
}
