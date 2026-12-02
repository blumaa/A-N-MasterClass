'use client';
// Settings sections as tabs (same pattern as the review feed tabs). Client side: the current tab
// follows the URL across layout reuse. Sections mirror Kajabi member Settings (G0).
import { usePathname } from 'next/navigation';
import { ButtonLink } from '@/components/ui/links';
import { Inline } from '@/components/ui/mds';
import { settingsAccountHref, settingsBillingHref, settingsNotificationsHref, settingsProfileHref } from '@/lib/routes';

const TABS = [
  { label: 'Profile', href: settingsProfileHref },
  { label: 'Account', href: settingsAccountHref },
  { label: 'Notifications', href: settingsNotificationsHref },
  { label: 'Billing', href: settingsBillingHref },
] as const;

export function SettingsTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Settings">
      <Inline gap="tight">
        {TABS.map((t) => {
          const current = pathname === t.href;
          return (
            <ButtonLink key={t.href} href={t.href} size="sm" variant={current ? 'primary' : 'ghost'} current={current}>
              {t.label}
            </ButtonLink>
          );
        })}
      </Inline>
    </nav>
  );
}
