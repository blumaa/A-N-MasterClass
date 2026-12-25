'use client';
// Dialog opened by the URL (`?add=…`): the page renders it, closing goes to `closeHref`.
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { Modal, ModalBody, ModalHeader } from '@/components/ui/mds';

export function RouteModal({ title, closeHref, children }: { title: string; closeHref: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <Modal open onClose={() => router.replace(closeHref, { scroll: false })} label={title}>
      <ModalHeader>{title}</ModalHeader>
      <ModalBody>{children}</ModalBody>
    </Modal>
  );
}
