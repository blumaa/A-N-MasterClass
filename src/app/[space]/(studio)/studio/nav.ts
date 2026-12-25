// Studio side nav SSOT (G38): eight sections. A section with several pages lists them as tabs; each
// page is gated by capability (G15). Section link = its first page the role may open.
// /studio redirects viewers without programs access to the first section.
import { studioCouponsHref, studioCustomersHref, studioOffersHref, studioPaymentsHref } from '@/features/checkout/paths';
import { studioClubsHref } from '@/features/clubs/paths';
import { studioCoachingHref } from '@/features/coaching/paths';
import { studioCommunitiesHref } from '@/features/community/paths';
import { studioPeopleHref } from '@/features/people/paths';
import { studioNavHref, studioSiteHref } from '@/features/site/paths';
import { studioBrandingHref, studioHref, studioLibraryHref } from '@/features/studio/paths';
import { studioTeamHref } from '@/features/team/paths';
import { can, type Capability } from '@/lib/auth/capabilities';
import type { NavItem, Role } from '@/lib/data/types';

type Page = NavItem & { cap: Capability };
type Section = { label: string; pages: readonly Page[] };

const single = (label: string, href: string, cap: Capability): Section => ({ label, pages: [{ label, href, cap }] });

const SECTIONS = [
  single('Content library', studioLibraryHref, 'products.edit'),
  single('Programs', studioHref, 'products.edit'),
  single('Coaching', studioCoachingHref, 'products.edit'),
  single('Clubs', studioClubsHref, 'products.edit'),
  single('Community groups', studioCommunitiesHref, 'products.edit'),
  {
    label: 'Space page',
    pages: [
      { label: 'Pages', href: studioSiteHref, cap: 'site.edit' },
      { label: 'Menu', href: studioNavHref, cap: 'site.edit' },
      { label: 'Look', href: studioBrandingHref, cap: 'branding.manage' },
    ],
  },
  {
    label: 'People',
    pages: [
      { label: 'Everyone', href: studioPeopleHref, cap: 'customers.manage' },
      { label: 'Customers', href: studioCustomersHref, cap: 'customers.manage' },
      { label: 'Team', href: studioTeamHref, cap: 'staff.manage' },
    ],
  },
  {
    label: 'Sales',
    pages: [
      { label: 'Offers', href: studioOffersHref, cap: 'offers.manage' },
      { label: 'Coupons', href: studioCouponsHref, cap: 'offers.manage' },
      { label: 'Payments', href: studioPaymentsHref, cap: 'payments.manage' },
    ],
  },
] as const satisfies readonly Section[];

export type TabbedSection = 'Space page' | 'People' | 'Sales';
export type StudioNavItem = NavItem & { tabs: NavItem[] };

export function studioNav(role: Role | null): StudioNavItem[] {
  if (!role) return [];
  const sections: readonly Section[] = SECTIONS;
  return sections.flatMap(({ label, pages }) => {
    const tabs = pages.filter((p) => can(role, p.cap)).map((p) => ({ label: p.label, href: p.href }));
    return tabs[0] ? [{ label, href: tabs[0].href, tabs }] : [];
  });
}
