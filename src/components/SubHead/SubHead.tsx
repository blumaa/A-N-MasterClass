// Title of one part of a page, its create button on the right, one line of context below.
import type { ReactNode } from 'react';
import { Heading, Stack, Text } from '@/components/ui/mds';
import styles from './SubHead.module.css';

type Props = { title: string; description?: string; action?: ReactNode; /** 3 inside an open item: its title is level 2. */ level?: 2 | 3 };

export function SubHead({ title, description, action, level = 2 }: Props) {
  return (
    <Stack gap="tight">
      <div className={styles.top}>
        <Heading level={level} variant="subtitle">
          {title}
        </Heading>
        {action}
      </div>
      {description ? <Text tone="muted">{description}</Text> : null}
    </Stack>
  );
}
