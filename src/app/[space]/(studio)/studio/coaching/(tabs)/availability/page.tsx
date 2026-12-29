// Studio > Coaching > Availability: weekly hours + date overrides.
import type { Metadata } from 'next';
import { Availability } from '@/features/coaching/components/Availability';
import { CoachingPage } from '../../CoachingPage';
import { coachingData } from '../../data';

export const metadata: Metadata = { title: 'Coaching availability' };

export default async function CoachingAvailabilityPage({ params }: PageProps<'/[space]/studio/coaching/availability'>) {
  const data = await coachingData(params);
  return (
    <CoachingPage>
      <Availability rules={data.rules} defaultHours={data.defaultHours} overrides={data.overrides} timeZone={data.settings.timeZone} />
    </CoachingPage>
  );
}
