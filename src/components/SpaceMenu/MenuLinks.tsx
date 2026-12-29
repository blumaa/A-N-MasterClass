'use client';
// Links of a site menu, the one the reader is in marked.
import { usePathname } from 'next/navigation';
import { AppLink } from '@/components/ui/links';
import type { NavItem } from '@/lib/data/types';
import { activeNavHref } from '@/lib/nav/activeNav';

/** `under`: address its pages live below, when that is not `href`. Marks the entry there. */
export type MenuItem = NavItem & { under?: string };

const pagesUnder = (item: MenuItem): string => item.under ?? item.href;

export function MenuLinks({ items, className }: { items: MenuItem[]; className: string }) {
  const active = activeNavHref(usePathname(), items.map(pagesUnder));
  return (
    <>
      {items.map((item) => (
        <span key={`${item.href}|${item.label}`} className={className}>
          <AppLink href={item.href} variant="plain" current={pagesUnder(item) === active}>
            {item.label}
          </AppLink>
        </span>
      ))}
    </>
  );
}
