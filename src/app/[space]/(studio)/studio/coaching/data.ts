// Studio > Coaching pages share one read: the viewer's coaching data, or 404.
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { studioCoaching, type StudioCoaching } from '@/features/coaching/api/studio';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

/** Once per request: the list (layout) and the open item both need it. */
const load = cache(async (space: string): Promise<StudioCoaching> => {
  const viewer = await currentViewer(space);
  const data = viewer ? await studioCoaching(getRepo(), viewer, new Date()) : null;
  if (!data) notFound();
  return data;
});

export const coachingData = async (params: Promise<{ space: string }>): Promise<StudioCoaching> => load((await params).space);
