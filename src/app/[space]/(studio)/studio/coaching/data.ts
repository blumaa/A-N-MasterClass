// Studio > Coaching pages share one read: the viewer's coaching data, or 404.
import { notFound } from 'next/navigation';
import { studioCoaching, type StudioCoaching } from '@/features/coaching/api/studio';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

export async function coachingData(params: Promise<{ space: string }>): Promise<StudioCoaching> {
  const { space } = await params;
  const viewer = await currentViewer(space);
  const data = viewer ? await studioCoaching(getRepo(), viewer, new Date()) : null;
  if (!data) notFound();
  return data;
}
