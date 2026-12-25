'use client';
// Studio section tabs as links, one page each. Client side so the current tab follows the URL
// (layouts do not re-render on navigation).
import { usePathname } from 'next/navigation';
import { ButtonLink } from '@/components/ui/links';
import type { NavItem } from '@/lib/data/types';
import { activeNavHref } from '@/lib/nav/activeNav';
import styles from './SectionTabs.module.css';

export function SectionTabs({ label, tabs }: { label: string; tabs: readonly NavItem[] }) {
  const active = activeNavHref(
    usePathname(),
    tabs.map((t) => t.href),
  );
  return (
    <nav aria-label={label} className={styles.tabs}>
      {tabs.map((t) => (
        <ButtonLink key={t.href} href={t.href} size="sm" variant={t.href === active ? 'secondary' : 'ghost'} current={t.href === active}>
          {t.label}
        </ButtonLink>
      ))}
    </nav>
  );
}
