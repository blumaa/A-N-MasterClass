'use client';
// Dialog opened by the URL (`?add=…`): the page renders it, closing goes to `closeHref`.
import { useRouter } from 'next/navigation';
import { useSyncExternalStore, type ReactNode } from 'react';
import { Dialog } from '@/components/Dialog/Dialog';

const noSubscribe = () => () => {};

export function RouteModal({ title, closeHref, children }: { title: string; closeHref: string; children: ReactNode }) {
  const router = useRouter();
  // MDS Modal portals into `document` while open; on a full page load it can only open in the browser.
  const inBrowser = useSyncExternalStore(noSubscribe, () => true, () => false);
  const close = () => router.replace(closeHref, { scroll: false });
  if (!inBrowser) return null;
  return (
    <Dialog open onClose={close} title={title}>
      {children}
    </Dialog>
  );
}
