'use client';
// App shell side nav (Studio, Platform). Client side so the current section follows the URL across
// layout reuse.
import { usePathname } from 'next/navigation';
import { NavLink } from '@/components/ui/links';
import { SideNav, SideNavGroup } from '@/components/ui/mds';
import { activeNavHref } from '@/lib/nav/activeNav';

/** `pages`: every page of the section, when it has more than the linked one. */
type Item = { href: string; label: string; pages?: readonly string[] };

const pagesOf = (item: Item): readonly string[] => item.pages ?? [item.href];

export function AppNav({ label, items }: { label: string; items: readonly Item[] }) {
  const active = activeNavHref(usePathname(), items.flatMap(pagesOf));
  return (
    <SideNav label={label}>
      <SideNavGroup>
        {items.map((item) => (
          <NavLink key={item.href} href={item.href} label={item.label} active={active !== null && pagesOf(item).includes(active)} />
        ))}
      </SideNavGroup>
    </SideNav>
  );
}
