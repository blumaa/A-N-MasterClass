// Studio > Coaching: title and tabs over each tab.
import type { ReactNode } from 'react';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { SectionTabs } from '@/components/SectionTabs/SectionTabs';
import { Stack } from '@/components/ui/mds';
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

export function CoachingHead() {
  return (
    <Stack gap="base">
      <PageHeader title="Coaching" />
      <SectionTabs label="Coaching" tabs={TABS} />
    </Stack>
  );
}

/** A tab that is one page. Sessions and Products are lists: ListArea. */
export function CoachingPage({ children }: { children: ReactNode }) {
  return (
    <Stack gap="loose">
      <CoachingHead />
      {children}
    </Stack>
  );
}
