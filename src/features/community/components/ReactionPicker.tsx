'use client';
// "Add reaction": small button opening a full emoji picker (frimousse, data from the jsDelivr CDN).
// Picking submits the same `react` op as the count buttons; errors show as a toast.
import { useRef, useState } from 'react';
import { EmojiPicker } from 'frimousse';
import type { FormAction } from '@/components/ActionForm/ActionForm';
import { useRunAction } from '@/components/forms/useRunAction';
import { Button, Icon, Popover, PopoverBody } from '@/components/ui/mds';
import styles from './ReactionPicker.module.css';

type Props = { action: FormAction; targetType: 'post' | 'comment'; targetId: string };

export function ReactionPicker({ action, targetType, targetId }: Props) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const { pending, run } = useRunAction(action);
  const pick = (emoji: string) => {
    setOpen(false);
    run({ op: 'react', targetType, targetId, emoji, on: 'true' });
  };
  return (
    <>
      <Button ref={anchor} variant="ghost" size="sm" iconOnly loading={pending} aria-expanded={open} aria-haspopup="dialog" aria-label="Add reaction" onClick={() => setOpen((v) => !v)}>
        <Icon name="smile" />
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
