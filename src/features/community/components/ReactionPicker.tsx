'use client';
// "Add reaction": small button opening a full emoji picker (frimousse, data from the jsDelivr CDN).
// Picking submits the same `react` op as the count buttons; errors show as a toast.
import { useRef, useState, useTransition } from 'react';
import { EmojiPicker } from 'frimousse';
import type { FormAction } from '@/components/ActionForm/ActionForm';
import { Button, Popover, PopoverBody, useToast } from '@/components/ui/mds';
import styles from './ReactionPicker.module.css';

type Props = { action: FormAction; targetType: 'post' | 'comment'; targetId: string };

export function ReactionPicker({ action, targetType, targetId }: Props) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const pick = (emoji: string) => {
    setOpen(false);
    const form = new FormData();
    for (const [k, v] of Object.entries({ op: 'react', targetType, targetId, emoji, on: 'true' })) form.set(k, v);
    start(async () => {
      const result = await action(null, form);
      if (result && !result.ok) toast({ title: result.message, tone: 'danger' });
    });
  };
  return (
    <>
      <Button ref={anchor} variant="ghost" size="sm" loading={pending} aria-expanded={open} aria-haspopup="dialog" aria-label="Add reaction" onClick={() => setOpen((v) => !v)}>
        <span aria-hidden="true">☺+</span>
      </Button>
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={anchor} label="Add reaction" placement="bottom-start">
        <PopoverBody>
          <EmojiPicker.Root className={styles.root} columns={8} onEmojiSelect={({ emoji }) => pick(emoji)}>
            <EmojiPicker.Search className={styles.search} autoFocus aria-label="Search emoji" />
            <EmojiPicker.Viewport className={styles.viewport}>
              <EmojiPicker.Loading className={styles.note}>Loading…</EmojiPicker.Loading>
              <EmojiPicker.Empty className={styles.note}>No emoji found.</EmojiPicker.Empty>
              <EmojiPicker.List />
            </EmojiPicker.Viewport>
          </EmojiPicker.Root>
        </PopoverBody>
      </Popover>
    </>
  );
}
