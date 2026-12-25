// Studio > Coaching sections as link tabs (one page each; Kajabi Coaching keeps sessions,
// products and scheduler settings apart).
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
] as const;

export const CoachingTabs = () => <SectionTabs label="Coaching" tabs={TABS} />;
