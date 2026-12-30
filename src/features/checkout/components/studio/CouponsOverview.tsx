// Studio > Coupons: list + create (G23). Limits, expiry and offers are set on each coupon's page.
import { DialogButton } from '@/components/Dialog/DialogButton';
import { ListBrowser } from '@/components/ListBrowser/ListBrowser';
import type { StudioCouponRow } from '../../api/coupons';
import { studioCouponHref } from '../../paths';
import { CodeAndDiscount, CouponState, discountLabel } from './CouponFields';
import { CouponForm } from './StudioForms';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function NewCoupon() {
  return (
    <DialogButton label="New coupon">
      <CouponForm fields={{ op: 'create' }} submit="Create coupon">
        <CodeAndDiscount />
      </CouponForm>
    </DialogButton>
  );
}

export function CouponsOverview({ coupons, locale, now }: { coupons: StudioCouponRow[]; locale: string; now: Date }) {
  const rows = coupons.map(({ coupon, uses }) => ({
    href: studioCouponHref(coupon.id),
    title: coupon.code,
    description: [
      discountLabel(coupon, locale),
      plural(coupon.offerIds.length, 'offer'),
      coupon.maxUses === null ? plural(uses, 'use') : `${uses} of ${coupon.maxUses} uses`,
    ].join(' · '),
    trailing: <CouponState coupon={coupon} now={now} />,
  }));
  const empty = { title: 'No coupons yet', description: 'A coupon code takes a percent or an amount off an offer.' };
  return <ListBrowser label="Search your coupons" sections={[{ value: 'coupons', label: 'Coupons', action: <NewCoupon />, rows, empty }]} />;
}
