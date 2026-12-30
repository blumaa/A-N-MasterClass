// Studio > Coaching > Products: nothing open. The list is in the layout.
import type { Metadata } from 'next';
import { PickOne } from '@/components/ListDetail/PaneNote';

export const metadata: Metadata = { title: 'Coaching products' };

export default function CoachingProductsPage() {
  return <PickOne what="a coaching product" />;
}
