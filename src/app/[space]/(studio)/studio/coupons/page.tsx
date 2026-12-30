// Studio > Sales > Coupons: nothing open. The list is in the layout.
import type { Metadata } from 'next';
import { PickOne } from '@/components/ListDetail/PaneNote';

export const metadata: Metadata = { title: 'Coupons' };

export default function StudioCouponsPage() {
  return <PickOne what="a coupon" />;
}
