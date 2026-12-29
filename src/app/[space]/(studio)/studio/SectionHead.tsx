// Title, create button and tabs over the pages of one Studio section (G38). Detail pages have a trail instead.
import type { ReactNode } from 'react';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { SectionTabs } from '@/components/SectionTabs/SectionTabs';
import { Stack } from '@/components/ui/mds';
import type { Viewer } from '@/lib/auth/viewer';
import { studioNav, type TabbedSection } from './nav';

type Props = {
  section: TabbedSection;
  viewer: Pick<Viewer, 'role' | 'space'>;
  /** Right of the title: the one thing you make on this page. */
  action?: ReactNode;
};

export function SectionHead({ section, viewer, action }: Props) {
  const item = studioNav(viewer).find((i) => i.key === section);
  const label = item?.label ?? section;
  const tabs = item?.tabs ?? [];
  return (
    <Stack gap="base">
      <PageHeader title={label} actions={action} />
      {tabs.length > 1 ? <SectionTabs label={label} tabs={tabs} /> : null}
    </Stack>
  );
}
