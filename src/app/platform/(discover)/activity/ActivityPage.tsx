// Frame of both My activity views (G33): platform top bar, title, List / Calendar switch.
import type { ReactNode } from 'react';
import { LinkTabs } from '@/components/LinkTabs/LinkTabs';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { Container, Stack } from '@/components/ui/mds';
import { platformActivityCalendarHref, platformActivityHref } from '@/lib/platformPaths';
import { platformAccount } from '../../platformAccount';
import { PlatformHeader } from '../../PlatformHeader';
import styles from '../page.module.css';

const VIEWS = [
  { label: 'List', href: platformActivityHref },
  { label: 'Calendar', href: platformActivityCalendarHref },
];

export async function ActivityPage({ profileId, current, children }: { profileId: string; current: string; children: ReactNode }) {
  return (
    <>
      <PlatformHeader account={await platformAccount(profileId)} />
      <Container width="wide">
        <main className={styles.main}>
          <Stack gap="loose">
            <PageHeader title="My activity" description="Everything you joined, from all spaces." />
            <LinkTabs label="View" tabs={VIEWS} current={current} />
            {children}
          </Stack>
        </main>
      </Container>
    </>
  );
}
