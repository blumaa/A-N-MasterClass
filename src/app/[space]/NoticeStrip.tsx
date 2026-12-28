// Strip above the header: something true for the whole page (staff preview G38, closed organization G50).
import type { ReactNode } from 'react';
import styles from './NoticeStrip.module.css';

export const NoticeStrip = ({ children }: { children: ReactNode }) => (
  <div role="status" className={styles.strip}>
    {children}
  </div>
);
