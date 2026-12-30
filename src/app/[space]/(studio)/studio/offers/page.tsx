// Studio > Sales > Offers: nothing open. The list is in the layout.
import type { Metadata } from 'next';
import { PickOne } from '@/components/ListDetail/PaneNote';

export const metadata: Metadata = { title: 'Offers' };

export default function StudioOffersPage() {
  return <PickOne what="an offer" />;
}
