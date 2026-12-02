// Studio > Coaching > schedule a group session (needs a group product).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GroupSessionForm } from '@/features/coaching/components/StudioSessions';
import { coachingData } from '../../data';

export const metadata: Metadata = { title: 'Schedule group session' };

export default async function NewGroupSessionPage({ params }: PageProps<'/[space]/studio/coaching/sessions/new'>) {
  const data = await coachingData(params);
  const groups = data.products.filter((p) => p.program.kind === 'group').map((p) => p.product);
  if (groups.length === 0) notFound();
  return <GroupSessionForm products={groups} timeZone={data.settings.timeZone} />;
}
