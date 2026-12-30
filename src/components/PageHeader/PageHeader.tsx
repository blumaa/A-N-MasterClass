'use client';
// Top of an app page: breadcrumb trail, title with badges, one line of context, page actions.
// Client: Breadcrumb renders SiteLink (a function cannot cross the server boundary).
import type { ReactNode } from 'react';
import { Breadcrumb, Heading, Text } from '@/components/ui/mds';
import { SiteLink } from '@/components/ui/SiteLink';
import styles from './PageHeader.module.css';

type Crumb = { label: string; href?: string };

type Props = {
  title: string;
  /** Page with large section titles (Look/Block). */
  large?: boolean;
  /** 2 = head of the item in a pane beside a list (ListDetail). */
  level?: 1 | 2;
  /** Trail above the title, root first. The current page is added as the last step. */
  crumbs?: Crumb[];
  description?: ReactNode;
  /** Beside the title (status, flags). */
  badges?: ReactNode;
  /** Right side (primary action first). */
  actions?: ReactNode;
};

export function PageHeader({ title, large = false, level = 1, crumbs, description, badges, actions }: Props) {
  return (
    <header className={styles.header}>
      {crumbs ? <Breadcrumb label="Breadcrumb" linkAs={SiteLink} items={[...crumbs, { label: title }]} /> : null}
      <div className={styles.top}>
        <div className={styles.titleRow}>
          <Heading level={level} variant={large ? 'display' : 'title'}>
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
