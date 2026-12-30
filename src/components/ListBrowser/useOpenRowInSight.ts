'use client';
import { useEffect, useRef } from 'react';

/** Item opened from elsewhere (a link, "New"): its row may be out of sight. Ref goes around the list. */
export function useOpenRowInSight(path: string) {
  const listRef = useRef<HTMLDivElement>(null);
  const seen = useRef(path);
  useEffect(() => {
    if (seen.current === path) return;
    seen.current = path;
    listRef.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }, [path]);
  return listRef;
}
