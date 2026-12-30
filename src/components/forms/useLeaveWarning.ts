'use client';
// Question before something would be lost: the browser's own when the tab closes or reloads, LeaveQuestion for links.
import { useEffect } from 'react';
import { holdBack, type Loss } from './leaveGuard';

export function useLeaveWarning(active: boolean, { keptUnder }: Loss = {}): void {
  useEffect(() => {
    if (!active) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    const release = holdBack({ keptUnder });
    return () => {
      window.removeEventListener('beforeunload', ask);
      release();
    };
  }, [active, keptUnder]);
}
