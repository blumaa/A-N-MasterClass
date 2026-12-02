// Member's own subscriptions and payment plans, with self-cancel (G5). Kajabi: Billing information.
import type { Metadata } from 'next';
import { cancelSubscriptionAction } from '@/features/checkout/actions';
import { memberSubscriptions } from '@/features/checkout/api/memberSubscriptions';
import { MemberSubscriptions } from '@/features/checkout/components/MemberSubscriptions';
import { getRepo } from '@/lib/data/getRepo';
import { memberViewer } from '../memberViewer';

export const metadata: Metadata = { title: 'Billing', robots: { index: false } };

export default async function BillingSettingsPage({ params }: PageProps<'/[space]/settings/billing'>) {
  const viewer = await memberViewer((await params).space);
  const rows = await memberSubscriptions(getRepo(), viewer.space.id, viewer.profile.id);
  return <MemberSubscriptions rows={rows} locale={viewer.space.locale} cancelAction={cancelSubscriptionAction} />;
}
