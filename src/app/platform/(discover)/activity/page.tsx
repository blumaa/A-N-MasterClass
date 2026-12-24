// My activity, list view (G33).
import type { Metadata } from 'next';
import { clubHref } from '@/features/clubs/paths';
import { coachingHref } from '@/features/coaching/paths';
import { Activity } from '@/features/platform/components/Activity';
import { programHref } from '@/features/programs/paths';
import { getRepo } from '@/lib/data/getRepo';
import { platformActivityHref } from '@/lib/platformPaths';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
import { currentViewerZone } from '@/lib/time/currentViewerZone';
import { ActivityPage } from './ActivityPage';
import { activityDates } from './dates';
import { loadActivity } from './loadActivity';

export const metadata: Metadata = { title: 'My activity' };

const MEMBER_PATHS = { program: programHref, coaching: coachingHref, club: clubHref };

export default async function ActivityListRoute() {
  const [{ viewer, profileId, things, now }, viewerZone] = await Promise.all([loadActivity(platformActivityHref), currentViewerZone()]);
  const dates = await activityDates(getRepo(), viewer, things, null, now);
  return (
    <ActivityPage profileId={profileId} current={platformActivityHref}>
      <Activity things={things} dates={dates} viewerZone={viewerZone} memberPath={MEMBER_PATHS} imageSrc={siteImageSrc} />
    </ActivityPage>
  );
}
