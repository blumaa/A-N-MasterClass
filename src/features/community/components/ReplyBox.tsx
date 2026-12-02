'use client';
// Reply under a comment: just a "Reply" button until clicked (Kajabi). Opening focuses the box;
// Cancel, Escape or a sent reply hides it again.
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/mds';
import { Composer, type ComposerProps } from './Composer';
import styles from './community.module.css';

type Props = Pick<ComposerProps, 'action' | 'fields' | 'members'> & { author: string };

export function ReplyBox({ author, ...composer }: Props) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) box.current?.querySelector('textarea')?.focus();
  }, [open]);
  const close = () => {
    setOpen(false);
    queueMicrotask(() => opener.current?.focus());
  };
  if (!open) {
    return (
      <div>
        <Button ref={opener} variant="ghost" size="sm" aria-label={`Reply to ${author}`} onClick={() => setOpen(true)}>
          Reply
        </Button>
      </div>
    );
  }
  return (
    <div
      ref={box}
      className={styles.replyBox}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !e.defaultPrevented) close();
      }}
    >
      <Composer {...composer} submit="Reply" label={`Reply to ${author}`} rows={2} onSent={close} />
      <div>
        <Button variant="ghost" size="sm" onClick={close}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
