// Studio > Coaching > Sessions: nothing open. The list is in the layout.
import type { Metadata } from 'next';
import { PickOne } from '@/components/ListDetail/PaneNote';

export const metadata: Metadata = { title: 'Coaching sessions' };

export default function StudioCoachingPage() {
  return <PickOne what="a session" />;
}
