// Studio > Coaching: title, create button and tabs over each tab page. Editors (one product, one
// session, new group session) have a trail instead.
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

export function CoachingPage({ action, children }: { action?: ReactNode; children: ReactNode }) {
  return (
    <Stack gap="loose">
      <Stack gap="base">
        <PageHeader title="Coaching" actions={action} />
        <SectionTabs label="Coaching" tabs={TABS} />
      </Stack>
      {children}
    </Stack>
  );
}
