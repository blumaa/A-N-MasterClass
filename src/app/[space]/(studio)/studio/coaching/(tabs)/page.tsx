// Studio > Coaching > Sessions (first tab): upcoming sessions.
import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/links';
import { StudioSessions } from '@/features/coaching/components/StudioSessions';
import { studioNewSessionHref } from '@/features/coaching/paths';
import { CoachingPage } from '../CoachingPage';
import { coachingData } from '../data';

export const metadata: Metadata = { title: 'Coaching sessions' };

export default async function StudioCoachingPage({ params }: PageProps<'/[space]/studio/coaching'>) {
  const data = await coachingData(params);
  // Only group sessions are scheduled by the coach; 1:1 clients book their own.
  const canSchedule = data.products.some((p) => p.program.kind === 'group');
  return (
    <CoachingPage action={canSchedule ? <ButtonLink href={studioNewSessionHref}>Schedule group session</ButtonLink> : null}>
      <StudioSessions upcoming={data.upcoming} timeZone={data.settings.timeZone} />
    </CoachingPage>
  );
}
