// Strip above the header while a super admin views as member (G30). `children`: the way back.
import type { ReactNode } from 'react';
import { Text } from '@/components/ui/mds';
import styles from './ViewAsBanner.module.css';

export function ViewAsBanner({ children }: { children: ReactNode }) {
  return (
    <div role="status" className={styles.banner}>
      <Text as="span" variant="note">
        Viewing as member
      </Text>
      {children}
    </div>
  );
}
