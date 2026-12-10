'use client';
// Top of an app page: breadcrumb trail, title with badges, one line of context, page actions.
// Client: Breadcrumb renders NextLink (a function cannot cross the server boundary).
import NextLink from 'next/link';
import type { ReactNode } from 'react';
import { Breadcrumb, Heading, Text } from '@/components/ui/mds';
import styles from './PageHeader.module.css';

type Crumb = { label: string; href?: string };

type Props = {
  title: string;
  /** Trail above the title, root first. The current page is added as the last step. */
  crumbs?: Crumb[];
  description?: ReactNode;
  /** Beside the title (status, flags). */
  badges?: ReactNode;
  /** Right side (primary action first). */
  actions?: ReactNode;
};

export function PageHeader({ title, crumbs, description, badges, actions }: Props) {
  return (
    <header className={styles.header}>
      {crumbs ? <Breadcrumb label="Breadcrumb" linkAs={NextLink} items={[...crumbs, { label: title }]} /> : null}
      <div className={styles.top}>
        <div className={styles.titleRow}>
          <Heading level={1} variant="title">
            {title}
          </Heading>
          {badges}
        </div>
        {actions ? <div className={styles.actions}>{actions}</div> : null}
      </div>
      {description ? <Text tone="secondary">{description}</Text> : null}
    </header>
  );
}
