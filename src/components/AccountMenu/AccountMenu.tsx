'use client';
// Account button in an app header (space, platform): avatar opens a popover with the person's name,
// their links and sign out.
import { useRef, useState, type ReactNode } from 'react';
import { Avatar, Button, Popover, PopoverBody, Text } from '@/components/ui/mds';
import styles from './AccountMenu.module.css';

type Props = {
  name: string;
  avatarSrc?: string | null;
  /** Second line under the name (e.g. role). */
  detail?: string;
  signOut: ReactNode;
  /** Links shown in the panel. */
  children: ReactNode;
};

export function AccountMenu({ name, avatarSrc, detail, signOut, children }: Props) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button ref={anchor} variant="ghost" size="sm" aria-expanded={open} aria-label={`Account: ${name}`} onClick={() => setOpen((v) => !v)}>
        <Avatar name={name} src={avatarSrc ?? undefined} size="sm" decorative />
      </Button>
      <Popover open={open} onClose={close} anchorRef={anchor} label="Account" placement="bottom-end">
        <PopoverBody>
          {/* A click on any link inside navigates; close so the panel does not linger. */}
          <div className={styles.panel} onClick={close}>
            <div>
              <Text variant="note" tone="muted">
                {name}
              </Text>
              {detail ? (
                <Text variant="note" tone="secondary">
                  {detail}
                </Text>
              ) : null}
            </div>
            {children}
            {signOut}
          </div>
        </PopoverBody>
      </Popover>
    </>
  );
}
