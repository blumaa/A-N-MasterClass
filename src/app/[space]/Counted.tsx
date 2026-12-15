// Top bar icon with an unread count on its corner (bell, envelope).
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/mds';
import styles from './Counted.module.css';

export function Counted({ count, children }: { count: number; children: ReactNode }) {
  return (
    <span className={styles.wrap}>
      {children}
      {count > 0 ? (
        <span className={styles.count} aria-hidden="true">
          <Badge tone="danger">{count > 99 ? '99+' : count}</Badge>
        </span>
      ) : null}
    </span>
  );
}
