// Studio > Coaching > Sessions (first tab): upcoming sessions on the left, the open one on the right (G61).
import { ListArea } from '@/components/ListDetail/ListArea';
import { StudioSessions } from '@/features/coaching/components/StudioSessions';
import { studioCoachingHref, studioSessionsHref } from '@/features/coaching/paths';
import { CoachingHead } from '../CoachingPage';
import { coachingData } from '../data';

export default async function StudioSessionsLayout({ params, children }: LayoutProps<'/[space]/studio/coaching'>) {
  const { upcoming, products, settings } = await coachingData(params);
  const groups = products.filter((p) => p.program.kind === 'group').map((p) => p.product);
  return (
    <ListArea
      head={<CoachingHead />}
      label="Open session"
      back={{ href: studioCoachingHref, name: 'Sessions' }}
      itemsUnder={studioSessionsHref}
      empty={upcoming.length === 0}
      list={<StudioSessions upcoming={upcoming} groups={groups} timeZone={settings.timeZone} />}
    >
      {children}
    </ListArea>
  );
}
