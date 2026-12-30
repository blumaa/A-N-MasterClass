'use client';
// Studio section tabs as links, one page each. Client side so the current tab follows the URL
// (layouts do not re-render on navigation).
import { usePathname } from 'next/navigation';
import { TabStrip } from '@/components/TabStrip/TabStrip';
import type { NavItem } from '@/lib/data/types';
import { activeNavHref } from '@/lib/nav/activeNav';

export function SectionTabs({ label, tabs }: { label: string; tabs: readonly NavItem[] }) {
  const active = activeNavHref(
    usePathname(),
    tabs.map((t) => t.href),
  );
  return <TabStrip label={label} tabs={tabs} current={active} look="line" />;
}
