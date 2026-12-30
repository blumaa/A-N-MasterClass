// Studio > Clubs: nothing open. The list is in the layout.
import type { Metadata } from 'next';
import { PickOne } from '@/components/ListDetail/PaneNote';

export const metadata: Metadata = { title: 'Clubs' };

export default function StudioClubsPage() {
  return <PickOne what="a club" />;
}
