// Studio > Coaching: title + section tabs over each tab page. Editors (one product, one
// session, new group session) sit outside this group with a back link instead.
import { Heading, Stack } from '@/components/ui/mds';
import { CoachingTabs } from './CoachingTabs';

export default function CoachingTabsLayout({ children }: LayoutProps<'/[space]/studio/coaching'>) {
  return (
    <Stack gap="loose">
      <Stack gap="base">
        <Heading level={1} variant="title">
          Coaching
        </Heading>
        <CoachingTabs />
      </Stack>
      {children}
    </Stack>
  );
}
