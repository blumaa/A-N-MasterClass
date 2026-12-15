'use client';
// Settings sections as tabs. Client side: the current tab follows the URL across layout reuse.
// Sections mirror Kajabi member Settings (G0).
import { usePathname } from 'next/navigation';
import { LinkTabs } from '@/components/LinkTabs/LinkTabs';
import { settingsAccountHref, settingsBillingHref, settingsNotificationsHref, settingsProfileHref } from '@/lib/routes';

const TABS = [
  { label: 'Profile', href: settingsProfileHref },
  { label: 'Account', href: settingsAccountHref },
  { label: 'Notifications', href: settingsNotificationsHref },
  { label: 'Billing', href: settingsBillingHref },
];

export function SettingsTabs() {
  return <LinkTabs label="Settings" tabs={TABS} current={usePathname()} />;
}
