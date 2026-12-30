// Studio > People: nothing open. The list is in the layout.
import type { Metadata } from 'next';
import { PickOne } from '@/components/ListDetail/PaneNote';

export const metadata: Metadata = { title: 'People' };

export default function StudioPeoplePage() {
  return <PickOne what="a person" />;
}
