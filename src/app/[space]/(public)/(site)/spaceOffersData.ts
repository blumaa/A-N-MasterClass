// Data of SpaceOffers: the person's things on this space, and what is still on offer to them.
import { memberPath } from '@/app/catalogPaths';
import { myClubs } from '@/features/clubs/api/member';
import { myCoaching } from '@/features/coaching/api/booking';
import { myCommunities } from '@/features/community/api/feed';
import { myDownloads } from '@/features/downloads/api/files';
import { availableHere } from '@/features/platform/api/catalog';
import { myPodcasts } from '@/features/podcasts/api/listen';
import { library } from '@/features/programs/api/library';
import type { Viewer } from '@/lib/auth/viewer';
import type { Repo } from '@/lib/data/repo';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';

export async function spaceOffersData(repo: Repo, viewer: Viewer, now: Date) {
  const profileId = viewer.profile?.id ?? null;
  const [all, communities, coaching, podcasts, downloads, clubs, catalog] = await Promise.all([
    library(repo, viewer, now),
    myCommunities(repo, viewer, now),
    myCoaching(repo, viewer, now),
    myPodcasts(repo, viewer, now),
    myDownloads(repo, viewer, now),
    myClubs(repo, viewer),
    availableHere(repo, viewer.space, { profileId, now, memberPath, imageSrc: siteImageSrc }),
  ]);
  const programs = all.filter((p) => p.hasAccess);
  const yours = { programs, communities, coaching, podcasts, downloads, clubs };
  // Editors open every program without a grant: those are theirs already, not for sale to them.
  const open = new Set(programs.map((p) => p.program.id));
  return {
    yours,
    hasYours: profileId !== null && Object.values(yours).some((list) => list.length > 0),
    available: catalog.filter((i) => !open.has(i.id)),
    signedIn: profileId !== null,
  };
}

export type SpaceOffersData = Awaited<ReturnType<typeof spaceOffersData>>;
