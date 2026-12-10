'use client';
// Studio > Coaching sections as link tabs (one page each; Kajabi Coaching keeps sessions,
// products and scheduler settings apart). Client side so the current tab follows the URL.
import { usePathname } from 'next/navigation';
import { ButtonLink } from '@/components/ui/links';
import {
  studioCoachingAvailabilityHref,
  studioCoachingHref,
  studioCoachingProductsHref,
  studioCoachingSettingsHref,
} from '@/features/coaching/paths';
import { activeNavHref } from '@/lib/nav/activeNav';
import styles from './CoachingTabs.module.css';

const TABS = [
  { href: studioCoachingHref, label: 'Sessions' },
  { href: studioCoachingProductsHref, label: 'Products' },
  { href: studioCoachingAvailabilityHref, label: 'Availability' },
  { href: studioCoachingSettingsHref, label: 'Settings' },
] as const;

export function CoachingTabs() {
  const active = activeNavHref(usePathname(), TABS.map((t) => t.href));
  return (
    <nav aria-label="Coaching" className={styles.tabs}>
      {TABS.map((t) => (
        <ButtonLink key={t.href} href={t.href} size="sm" variant={t.href === active ? 'secondary' : 'ghost'} current={t.href === active}>
          {t.label}
        </ButtonLink>
      ))}
    </nav>
  );
}
