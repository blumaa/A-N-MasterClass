'use client';
// Studio side nav + a way back to the public site at the bottom (Studio has no site header, G0
// Kajabi admin). Client side so the current section follows the URL across layout reuse.
import { usePathname } from 'next/navigation';
import { NavLink } from '@/components/ui/links';
import { SideNav, SideNavGroup } from '@/components/ui/mds';
import { activeNavHref } from './nav';
import styles from './StudioNav.module.css';

type Item = { href: string; label: string };

export function StudioNav({ items }: { items: readonly Item[] }) {
  const active = activeNavHref(usePathname(), items.map((i) => i.href));
  return (
    <SideNav label="Studio" className={styles.nav}>
      <SideNavGroup>
        {items.map((item) => (
          <NavLink key={item.href} href={item.href} label={item.label} active={item.href === active} />
        ))}
      </SideNavGroup>
      <SideNavGroup className={styles.end}>
        <NavLink href="/" label="View site" />
      </SideNavGroup>
    </SideNav>
  );
}
