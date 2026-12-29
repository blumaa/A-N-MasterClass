'use client';
// Part of a page that links jump to (/#id). Next drops the jump when a loading screen shows first
// (target not there yet, layout-router), so the part scrolls to itself once it is on the page.
import { useEffect, useRef, type ReactNode } from 'react';
import styles from './JumpTarget.module.css';

export function JumpTarget({ id, children }: { id: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.location.hash === `#${id}`) ref.current?.scrollIntoView();
  }, [id]);
  return (
    <div id={id} ref={ref} className={styles.target}>
      {children}
    </div>
  );
}
