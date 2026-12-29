// Title and tabs over the pages of one Studio section (G38). Detail pages have a back link instead.
import { SectionTabs } from '@/components/SectionTabs/SectionTabs';
import { Heading, Stack } from '@/components/ui/mds';
import type { Viewer } from '@/lib/auth/viewer';
import { studioNav, type TabbedSection } from './nav';

export function SectionHead({ section, viewer }: { section: TabbedSection; viewer: Pick<Viewer, 'role' | 'space'> }) {
  const item = studioNav(viewer).find((i) => i.key === section);
  const label = item?.label ?? section;
  const tabs = item?.tabs ?? [];
  return (
    <Stack gap="base">
      <Heading level={1} variant="title">
        {label}
      </Heading>
      {tabs.length > 1 ? <SectionTabs label={label} tabs={tabs} /> : null}
    </Stack>
  );
}
