// Title + tabs of a section outside the forum (G30: Events, Members).
import { LinkTabs } from '@/components/LinkTabs/LinkTabs';
import { Heading, Stack } from '@/components/ui/mds';
import type { NavItem } from '@/lib/data/types';

export function SectionHead({ title, tabs, current }: { title: string; tabs: readonly NavItem[]; current: string }) {
  return (
    <Stack gap="base">
      <Heading level={1} variant="title">
        {title}
      </Heading>
      <LinkTabs label={title} tabs={tabs} current={current} />
    </Stack>
  );
}
