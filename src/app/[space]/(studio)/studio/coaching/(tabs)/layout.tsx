// Studio > Coaching: title + section tabs over each tab page. Editors (one product, one
// session, new group session) sit outside this group with a back link instead.
import { Heading, Stack } from '@/components/ui/mds';
import { SectionTabs } from '@/components/SectionTabs/SectionTabs';
import {
  studioCoachingAvailabilityHref,
  studioCoachingHref,
  studioCoachingProductsHref,
  studioCoachingSettingsHref,
} from '@/features/coaching/paths';

const TABS = [
  { href: studioCoachingHref, label: 'Sessions' },
  { href: studioCoachingProductsHref, label: 'Products' },
  { href: studioCoachingAvailabilityHref, label: 'Availability' },
  { href: studioCoachingSettingsHref, label: 'Settings' },
];

export default function CoachingTabsLayout({ children }: LayoutProps<'/[space]/studio/coaching'>) {
  return (
    <Stack gap="loose">
      <Stack gap="base">
        <Heading level={1} variant="title">
          Coaching
        </Heading>
        <SectionTabs label="Coaching" tabs={TABS} />
      </Stack>
      {children}
    </Stack>
  );
}
