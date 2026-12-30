'use client';
// List on the left, the open item on the right (G58). Lives in a layout, so the list keeps its place, search and
// scroll while items change. One pane only: the next item replaces it. Narrow screens show the list or the item.
import { usePathname } from 'next/navigation';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { BackLink } from '@/components/ui/links';
import styles from './ListDetail.module.css';

/** Address start of every item page, with the last slash: "/studio/library/". */
type Items = { itemsUnder: string };

const useItemOpen = (itemsUnder: string): boolean => (usePathname() ?? '').startsWith(itemsUnder);

type Props = Items & {
  /** Name of the pane for screen readers. */
  label: string;
  /** Page of the list alone. */
  back: { href: string; name: string };
  list: ReactNode;
  /** Nothing to pick yet: the list has the full width. */
  single?: boolean;
  /** The open item, or a hint to pick one. */
  children: ReactNode;
};

/** The design system makes page scrolling smooth; a new screen starts in place, it does not glide there. */
const jumpTo = (top: number) => window.scrollTo({ top, behavior: 'instant' });

/** Phone: open an item at its top, come back to the same spot of the list. Wide: only the pane goes to its top. */
function usePlace(open: boolean) {
  const path = usePathname();
  const listRef = useRef<HTMLDivElement>(null);
  const paneRef = useRef<HTMLElement>(null);
  const last = useRef({ path, open });
  const spot = useRef(0);
  const covered = useRef(false);
  // Layout effect: the item is at its top before it shows, no jump after.
  useLayoutEffect(() => {
    const before = last.current;
    last.current = { path, open };
    if (before.path === path) return;
    if (paneRef.current) paneRef.current.scrollTop = 0;
    if (open) {
      covered.current = !listRef.current?.offsetParent;
      if (!covered.current) return;
      jumpTo(0);
      paneRef.current?.focus({ preventScroll: true });
    } else if (before.open && covered.current) {
      jumpTo(spot.current);
      spot.current = 0;
    }
  }, [path, open]);
  const remember = () => {
    if (!open) spot.current = window.scrollY;
  };
  return { listRef, paneRef, remember };
}

export function ListDetail({ label, back, itemsUnder, list, single = false, children }: Props) {
  const open = useItemOpen(itemsUnder);
  const { listRef, paneRef, remember } = usePlace(open);
  const pane = open || !single;
  return (
    <div className={[styles.layout, pane && styles.split, open && styles.open].filter(Boolean).join(' ')}>
      <div ref={listRef} className={styles.list} onClickCapture={remember}>
        {list}
      </div>
      {pane ? (
        <section ref={paneRef} aria-label={label} tabIndex={-1} className={styles.pane}>
          {open ? (
            <div className={styles.back}>
              <BackLink href={back.href}>{back.name}</BackLink>
            </div>
          ) : null}
          {children}
        </section>
      ) : null}
    </div>
  );
}

/** Page head over a ListDetail: gone on narrow screens while an item is open, so the item has the screen. */
export function BehindItem({ itemsUnder, children }: Items & { children: ReactNode }) {
  return <div className={useItemOpen(itemsUnder) ? styles.behind : undefined}>{children}</div>;
}
