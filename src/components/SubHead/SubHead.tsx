// Title of one part of a page, its create button on the right, one line of context below.
import type { ReactNode } from 'react';
import { Heading, Stack, Text } from '@/components/ui/mds';
import styles from './SubHead.module.css';

type Props = { title: string; description?: string; action?: ReactNode };

export function SubHead({ title, description, action }: Props) {
  return (
    <Stack gap="tight">
      <div className={styles.top}>
        <Heading level={2} variant="subtitle">
          {title}
        </Heading>
        {action}
      </div>
      {description ? <Text tone="muted">{description}</Text> : null}
    </Stack>
  );
}
