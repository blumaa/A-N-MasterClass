'use client';
// Dialog with a title and a close button. Content mounts when it opens, so forms start fresh each time.
import { type ReactNode } from 'react';
import { Button, Icon, Inline, Modal, ModalBody, ModalHeader } from '@/components/ui/mds';
import { DialogCloseProvider } from './dialogClose';

type Props = { open: boolean; onClose: () => void; title: string; children: ReactNode };

export function Dialog({ open, onClose, title, children }: Props) {
  if (!open) return null;
  return (
    <Modal open onClose={onClose} label={title}>
      <ModalHeader>
        <Inline justify="between">
          {title}
          <Button variant="ghost" size="sm" iconOnly aria-label="Close" onClick={onClose}>
            <Icon name="close" />
          </Button>
        </Inline>
      </ModalHeader>
      <ModalBody>
        <DialogCloseProvider value={onClose}>{children}</DialogCloseProvider>
      </ModalBody>
    </Modal>
  );
}
