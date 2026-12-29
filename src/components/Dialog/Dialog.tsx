'use client';
// Dialog with a title and a close button. Content mounts when it opens, so forms start fresh each time.
// Closing with typed text in it asks first; a form that saved closes it without a question.
// A form that clears itself but stays open (it shows a sign-in link) has nothing left to lose.
import { useState, type FormEvent, type ReactNode } from 'react';
import { useLeaveWarning } from '@/components/forms/useLeaveWarning';
import { Button, ConfirmDialog, Icon, Inline, Modal, ModalBody, ModalHeader } from '@/components/ui/mds';
import { DialogCloseProvider } from './dialogClose';

type Props = { open: boolean; onClose: () => void; title: string; children: ReactNode };

const isSearch = (target: EventTarget) => target instanceof HTMLInputElement && target.type === 'search';

function OpenDialog({ onClose, title, children }: Omit<Props, 'open'>) {
  const [changed, setChanged] = useState(false);
  const [asking, setAsking] = useState(false);
  useLeaveWarning(changed);
  const close = () => {
    if (asking) return;
    if (changed) setAsking(true);
    else onClose();
  };
  const track = (e: FormEvent) => {
    if (!isSearch(e.target)) setChanged(true);
  };
  return (
    <>
      <Modal open onClose={close} label={title}>
        <ModalHeader>
          <Inline justify="between">
            {title}
            <Button variant="ghost" size="sm" iconOnly aria-label="Close" onClick={close}>
              <Icon name="close" />
            </Button>
          </Inline>
        </ModalHeader>
        <ModalBody>
          <div onInput={track} onDrop={() => setChanged(true)} onReset={() => setChanged(false)}>
            <DialogCloseProvider value={onClose}>{children}</DialogCloseProvider>
          </div>
        </ModalBody>
      </Modal>
      <ConfirmDialog
        open={asking}
        onClose={() => setAsking(false)}
        onConfirm={async () => onClose()}
        title="Discard changes?"
        description="What you typed is not saved yet."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        tone="warning"
      />
    </>
  );
}

export function Dialog({ open, ...props }: Props) {
  return open ? <OpenDialog {...props} /> : null;
}
