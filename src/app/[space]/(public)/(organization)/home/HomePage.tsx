// Frame of both Home views (G35): title, List / Calendar switch.
import type { ReactNode } from 'react';
import { LinkTabs } from '@/components/LinkTabs/LinkTabs';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { Stack } from '@/components/ui/mds';
import { homeCalendarHref, homePath } from '@/lib/organizationPaths';

const VIEWS = [
  { label: 'List', href: homePath },
  { label: 'Calendar', href: homeCalendarHref },
];

export function HomePage({ current, children }: { current: string; children: ReactNode }) {
  return (
    <Stack gap="loose">
      <PageHeader title="Home" large description="Everything you have, from all spaces." />
      <LinkTabs label="View" tabs={VIEWS} current={current} />
      {children}
    </Stack>
  );
}
