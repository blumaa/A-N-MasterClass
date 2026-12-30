'use client';
// Line across the top of the screen while the clicked link's page loads. Next's hook works only inside
// the link, so every SiteLink holds one; it draws in <body>, where no parent can clip it.
// Readers hear the new page from Next's route announcer.
import { useLinkStatus } from 'next/link';
import { createPortal } from 'react-dom';
import styles from './LinkPending.module.css';

export function LinkPending() {
  const { pending } = useLinkStatus();
  return pending ? createPortal(<span aria-hidden data-link-pending className={styles.line} />, document.body) : null;
}
