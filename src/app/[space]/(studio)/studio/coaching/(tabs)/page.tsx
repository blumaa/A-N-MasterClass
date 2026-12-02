// Studio > Coaching > Sessions (first tab): upcoming sessions.
import type { Metadata } from 'next';
import { StudioSessions } from '@/features/coaching/components/StudioSessions';
import { coachingData } from '../data';

export const metadata: Metadata = { title: 'Coaching sessions' };

export default async function StudioCoachingPage({ params }: PageProps<'/[space]/studio/coaching'>) {
  const data = await coachingData(params);
  return (
    <StudioSessions
      upcoming={data.upcoming}
      timeZone={data.settings.timeZone}
      canSchedule={data.products.some((p) => p.program.kind === 'group')}
    />
  );
}
