// Studio > Sales > Coupons: list on the left, the open coupon on the right (G61).
import { notFound } from 'next/navigation';
import { ListArea } from '@/components/ListDetail/ListArea';
import { studioCoupons } from '@/features/checkout/api/coupons';
import { CouponsOverview } from '@/features/checkout/components/studio/CouponsOverview';
import { studioCouponsHref } from '@/features/checkout/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { SectionHead } from '../SectionHead';

export default async function StudioCouponsLayout({ params, children }: LayoutProps<'/[space]/studio/coupons'>) {
  const viewer = await currentViewer((await params).space);
  const coupons = viewer ? await studioCoupons(getRepo(), viewer) : null;
  if (!viewer || !coupons) notFound();
  return (
    <ListArea
      head={<SectionHead section="Sales" viewer={viewer} />}
      label="Open coupon"
      back={{ href: studioCouponsHref, name: 'Coupons' }}
      empty={coupons.length === 0}
      list={<CouponsOverview coupons={coupons} locale={viewer.space.locale} now={new Date()} />}
    >
      {children}
    </ListArea>
  );
}
