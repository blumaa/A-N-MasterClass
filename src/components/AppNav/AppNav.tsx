'use client';
// App shell side nav (Studio, Platform). Client side so the current section follows the URL across
// layout reuse.
import { usePathname } from 'next/navigation';
import { NavLink } from '@/components/ui/links';
import { SideNav, SideNavGroup } from '@/components/ui/mds';
import { activeNavHref } from '@/lib/nav/activeNav';

type Item = { href: string; label: string };

export function AppNav({ label, items }: { label: string; items: readonly Item[] }) {
  const active = activeNavHref(usePathname(), items.map((i) => i.href));
  return (
    <SideNav label={label}>
      <SideNavGroup>
        {items.map((item) => (
          <NavLink key={item.href} href={item.href} label={item.label} active={item.href === active} />
        ))}
      </SideNavGroup>
    </SideNav>
  );
}
