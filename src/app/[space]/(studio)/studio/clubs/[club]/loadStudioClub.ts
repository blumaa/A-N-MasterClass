// One club for its Studio tabs: the club with members, and the way into its meetings. 404 = no access.
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { studioClub } from '@/features/clubs/api/studio';
import { clubScope } from '@/features/community/api/clubMeetings';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

export const loadStudioClub = cache(async (space: string, clubId: string) => {
  const viewer = await currentViewer(space);
  const repo = getRepo();
  const data = viewer && (await studioClub(repo, viewer, clubId));
  const scope = data && (await clubScope(repo, viewer, clubId, new Date()));
  if (!data || !scope) notFound();
  return { viewer, ...data, scope };
});
