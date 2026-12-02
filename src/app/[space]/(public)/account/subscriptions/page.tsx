// Old URL: subscriptions moved to Settings > Billing.
import { permanentRedirect } from 'next/navigation';
import { settingsBillingHref } from '@/lib/routes';

export default function OldSubscriptionsPage() {
  permanentRedirect(settingsBillingHref);
}
