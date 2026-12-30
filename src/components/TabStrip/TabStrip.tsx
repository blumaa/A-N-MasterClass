'use client';
// The one row of link tabs (SectionTabs, LinkTabs). Too many for the screen: it scrolls, and starts
// with the current tab in view.
import { useEffect, useRef } from 'react';
import { ButtonLink } from '@/components/ui/links';
import type { NavItem } from '@/lib/data/types';
import styles from './TabStrip.module.css';

type Props = {
  label: string;
  tabs: readonly NavItem[];
  current: string | null | undefined;
  /** Filled current tab, or outlined with a line under the row. */
  look: 'filled' | 'line';
};

export function TabStrip({ label, tabs, current, look }: Props) {
  const strip = useRef<HTMLElement>(null);
  useEffect(() => {
    const row = strip.current;
    const tab = row?.querySelector<HTMLElement>('[aria-current]');
    if (!row || !tab) return;
    const box = row.getBoundingClientRect();
    const at = tab.getBoundingClientRect();
    // Only the row moves, never the page.
    if (at.right > box.right) row.scrollLeft += at.right - box.right;
    else if (at.left < box.left) row.scrollLeft -= box.left - at.left;
  }, [current]);
  return (
    <nav ref={strip} aria-label={label} className={look === 'line' ? `${styles.strip} ${styles.line}` : styles.strip}>
      {tabs.map((t) => {
        const on = t.href === current;
        return (
          <ButtonLink key={t.href} href={t.href} size="sm" variant={on ? (look === 'line' ? 'secondary' : 'primary') : 'ghost'} current={on}>
            {t.label}
          </ButtonLink>
        );
      })}
    </nav>
  );
}
