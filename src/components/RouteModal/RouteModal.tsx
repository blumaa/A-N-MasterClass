'use client';
// Dialog opened by the URL (`?add=…`): the page renders it, closing goes to `closeHref`.
import { useRouter } from 'next/navigation';
import { useSyncExternalStore, type ReactNode } from 'react';
import { Button, Inline, Modal, ModalBody, ModalHeader } from '@/components/ui/mds';

const noSubscribe = () => () => {};

export function RouteModal({ title, closeHref, children }: { title: string; closeHref: string; children: ReactNode }) {
  const router = useRouter();
  // MDS Modal portals into `document` while open; on a full page load it can only open in the browser.
  const inBrowser = useSyncExternalStore(noSubscribe, () => true, () => false);
  const close = () => router.replace(closeHref, { scroll: false });
  if (!inBrowser) return null;
  return (
    <Modal open onClose={close} label={title}>
      <ModalHeader>
        <Inline justify="between">
          {title}
          <Button variant="ghost" size="sm" onClick={close}>
            Close
          </Button>
        </Inline>
      </ModalHeader>
      <ModalBody>{children}</ModalBody>
    </Modal>
  );
}
