// Strip above the header during a staff preview (G38). `children`: the way back.
import type { ReactNode } from 'react';
import { Text } from '@/components/ui/mds';
import type { ViewAs } from '@/lib/auth/viewAsMode';
import styles from './ViewAsBanner.module.css';

const TEXT: Record<ViewAs, string> = { member: 'Viewing as member', unpaid: 'Viewing as someone who hasn’t paid' };

export function ViewAsBanner({ mode, children }: { mode: ViewAs; children: ReactNode }) {
  return (
    <div role="status" className={styles.banner}>
      <Text as="span" variant="note">
        {TEXT[mode]}
      </Text>
      {children}
    </div>
  );
}
