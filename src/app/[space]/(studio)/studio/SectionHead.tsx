// Title and tabs over the pages of one Studio section (G38). Detail pages have a back link instead.
import { SectionTabs } from '@/components/SectionTabs/SectionTabs';
import { Heading, Stack } from '@/components/ui/mds';
import type { Role } from '@/lib/data/types';
import { studioNav, type TabbedSection } from './nav';

export function SectionHead({ section, role }: { section: TabbedSection; role: Role | null }) {
  const tabs = studioNav(role).find((i) => i.label === section)?.tabs ?? [];
  return (
    <Stack gap="base">
      <Heading level={1} variant="title">
        {section}
      </Heading>
      {tabs.length > 1 ? <SectionTabs label={section} tabs={tabs} /> : null}
    </Stack>
  );
}
