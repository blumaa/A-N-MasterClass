// Who wrote it and when, with photo; badges after the date, the "…" menu at the end.
import type { ReactNode } from 'react';
import { Face } from '@/components/Face/Face';
import { Text } from '@/components/ui/mds';
import type { Author } from '../api/present';
import styles from './community.module.css';

type Props = { author: Author; when: string; size?: 'sm' | 'md'; badges?: ReactNode; menu?: ReactNode };

export function Byline({ author, when, size = 'md', badges, menu }: Props) {
  return (
    <div className={styles.byline}>
      <Face person={author} size={size} />
      <div className={styles.who}>
        <Text as="span" variant="label">
          {author.name}
        </Text>
        <Text as="span" variant="meta" tone="muted">
          {when}
        </Text>
        {badges}
      </div>
      {menu}
    </div>
  );
}
