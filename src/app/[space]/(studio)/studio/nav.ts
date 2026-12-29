// Studio side nav SSOT (G38, G47). A space has its own things; the hub has what its organization shares. A section with several pages lists them as tabs; each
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
import { isHubSpace } from '@/config/platform';
import { can, type Capability } from '@/lib/auth/capabilities';
import type { Viewer } from '@/lib/auth/viewer';
import type { NavItem } from '@/lib/data/types';
import { studioEmailHref, studioFrontPageHref, studioHistoryHref, studioSpacesHref } from '@/lib/organizationPaths';

type Page = NavItem & { cap: Capability };
/** `only`: shown on the hub, or on spaces; absent = both. `hubLabel`: its name on the hub. */
type Section = { label: string; hubLabel?: string; only?: 'hub' | 'space'; pages: readonly (Page & Pick<Section, 'only'>)[] };

const single = (label: string, href: string, cap: Capability, only?: Section['only']): Section => ({ label, only, pages: [{ label, href, cap }] });

const SECTIONS = [
  single('Content library', studioLibraryHref, 'products.edit', 'space'),
  single('Programs', studioHref, 'products.edit', 'space'),
  single('Coaching', studioCoachingHref, 'products.edit', 'space'),
  single('Clubs', studioClubsHref, 'products.edit', 'space'),
  single('Community groups', studioCommunitiesHref, 'community.edit'),
  {
    label: 'Space page',
    hubLabel: 'Front page',
    pages: [
      { label: 'Pages', href: studioSiteHref, cap: 'site.edit' },
      { label: 'Menu', href: studioNavHref, cap: 'site.edit' },
      { label: 'Look', href: studioBrandingHref, cap: 'branding.manage' },
      { label: 'Front page', href: studioFrontPageHref, cap: 'settings.manage', only: 'space' },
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
    only: 'space',
    pages: [
      { label: 'Offers', href: studioOffersHref, cap: 'offers.manage' },
      { label: 'Coupons', href: studioCouponsHref, cap: 'offers.manage' },
      { label: 'Payments', href: studioPaymentsHref, cap: 'payments.manage' },
    ],
  },
  single('Spaces', studioSpacesHref, 'settings.manage', 'hub'),
  single('Email', studioEmailHref, 'settings.manage', 'hub'),
  single('History', studioHistoryHref, 'settings.manage'),
] as const satisfies readonly Section[];

export type TabbedSection = 'Space page' | 'People' | 'Sales';
/** `key`: the section whatever it is called here. */
export type StudioNavItem = NavItem & { key: string; tabs: NavItem[] };

type NavViewer = Pick<Viewer, 'role' | 'space'>;

export function studioNav({ role, space }: NavViewer): StudioNavItem[] {
  if (!role) return [];
  const hub = isHubSpace(space);
  const here = ({ only }: Pick<Section, 'only'>) => !only || (only === 'hub') === hub;
  const sections: readonly Section[] = SECTIONS;
  return sections.filter(here).flatMap(({ label, hubLabel, pages }) => {
    const tabs = pages.filter((p) => here(p) && can(role, p.cap)).map((p) => ({ label: p.label, href: p.href }));
    return tabs[0] ? [{ key: label, label: (hub && hubLabel) || label, href: tabs[0].href, tabs }] : [];
  });
}

/** Sections of the organization that show in the Studio of a space on the same address (G55). */
const SHARED_SECTIONS = ['Community groups', 'Spaces', 'Email'];

/** One Studio per address: the space's sections, then what its organization adds. History stays last. */
export function siteStudioNav([site, organization]: readonly [NavViewer, NavViewer?]): StudioNavItem[] {
  const own = studioNav(site);
  if (!organization) return own;
  const added = studioNav(organization).filter((s) => SHARED_SECTIONS.includes(s.key) && !own.some((o) => o.key === s.key));
  const isHistory = (s: StudioNavItem) => s.key === 'History';
  return [...own.filter((s) => !isHistory(s)), ...added, ...own.filter(isHistory)];
}
