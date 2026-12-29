// Studio > Coupons > one coupon (G23).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { studioCoupon } from '@/features/checkout/api/coupons';
import { CouponEditor } from '@/features/checkout/components/studio/CouponEditor';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

export const metadata: Metadata = { title: 'Coupon' };

export default async function StudioCouponPage({ params }: PageProps<'/[space]/studio/coupons/[id]'>) {
  const { space, id } = await params;
  const viewer = await currentViewer(space);
  const detail = viewer ? await studioCoupon(getRepo(), viewer, id) : null;
  if (!viewer || !detail) notFound();
  return <CouponEditor detail={detail} now={new Date()} locale={viewer.space.locale} />;
}
