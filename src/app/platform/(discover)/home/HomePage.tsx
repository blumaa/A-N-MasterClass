// Frame of both Home views (G35): platform top bar, title, List / Calendar switch.
import type { ReactNode } from 'react';
import { LinkTabs } from '@/components/LinkTabs/LinkTabs';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { Container, Stack } from '@/components/ui/mds';
import { platformHomeCalendarHref, platformHomeHref } from '@/lib/platformPaths';
import { platformAccount } from '../../platformAccount';
import { PlatformHeader } from '../../PlatformHeader';
import styles from '../page.module.css';

const VIEWS = [
  { label: 'List', href: platformHomeHref },
  { label: 'Calendar', href: platformHomeCalendarHref },
];

export async function HomePage({ profileId, current, children }: { profileId: string; current: string; children: ReactNode }) {
  return (
    <>
      <PlatformHeader account={await platformAccount(profileId)} />
      <Container width="wide">
        <main className={styles.main}>
          <Stack gap="loose">
            <PageHeader title="Home" description="Everything you have, from all spaces." />
            <LinkTabs label="View" tabs={VIEWS} current={current} />
            {children}
          </Stack>
        </main>
      </Container>
    </>
  );
}
