// Studio > Coaching > Settings: booking rules + Google Calendar (`?calendar=` = connect outcome).
import type { Metadata } from 'next';
import { connectCalendarAction, disconnectCalendarAction } from '@/features/coaching/actions';
import type { ConnectOutcome } from '@/features/coaching/api/googleConnect';
import { CoachingSettings } from '@/features/coaching/components/CoachingSettings';
import { CoachingPage } from '../../CoachingPage';
import { coachingData } from '../../data';

export const metadata: Metadata = { title: 'Coaching settings' };

const OUTCOMES: readonly ConnectOutcome[] = ['connected', 'denied', 'failed'];
const outcomeOf = (v: string | string[] | undefined): ConnectOutcome | null => OUTCOMES.find((o) => o === v) ?? null;

export default async function CoachingSettingsPage({ params, searchParams }: PageProps<'/[space]/studio/coaching/settings'>) {
  const [data, query] = await Promise.all([coachingData(params), searchParams]);
  const calendar = data.canManageCalendar
    ? { connection: data.calendar, outcome: outcomeOf(query.calendar), connect: connectCalendarAction, disconnect: disconnectCalendarAction }
    : null;
  return (
    <CoachingPage>
      <CoachingSettings settings={data.settings} calendar={calendar} />
    </CoachingPage>
  );
}
