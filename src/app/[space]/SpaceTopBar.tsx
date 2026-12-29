// Server side of the menus (G54). Top row: the organization's, same links and look on every page of its
// site, also inside a space. Second row: the space's own, only there. Studio and a space hidden from this
// viewer keep one row with the space's own name (Studio: View site only, G0 Kajabi admin).
// Signed in: the envelope with the global inbox count (G30). A closed organization (G50) shows its end
// date above. One address for space and organization (G55): both rows on every page, one name. Staff get the preview switches (G38); during a preview, a banner with the way back.
import { isHubSpace } from '@/config/platform';
import { SpaceMenu } from '@/components/SpaceMenu/SpaceMenu';
import { spaceMarks, spaceTheme } from '@/features/branding/api/branding';
import { headerVars } from '@/features/branding/preview';
import { unreadDms } from '@/features/community/api/dms';
import { siteUnread } from '@/features/community/api/notifications';
import { sectionLinks } from '@/features/community/sections';
import { belongsToSpace, shutOut } from '@/lib/auth/belongs';
import { currentOrganization } from '@/lib/auth/currentViewer';
import { sessionsEnabled } from '@/lib/auth/session';
import { siteViewers } from '@/lib/auth/siteViewers';
import type { Viewer } from '@/lib/auth/viewer';
import { getRepo } from '@/lib/data/getRepo';
import type { NavItem, Product, Space } from '@/lib/data/types';
import { signInHref } from '@/lib/routes';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
import { sectionShell } from './sectionShell';
import { SignOutForm } from './SignOutForm';
import { SpaceHeader } from './SpaceHeader';
import { ClosingNotice } from './ClosingNotice';
import { ViewAsBanner } from './ViewAsBanner';
import { ViewAsSwitch } from './ViewAsSwitch';
import { accountLinks, headerLinks, organizationHref, previewChoices, spaceLinks } from './topBarLinks';

type Props = {
  viewer: Viewer;
  /** The site's own menu; null while the space is hidden from this viewer (name only). */
  site: NavItem[] | null;
  /** Studio shell: a way back to the site instead of site links. */
  studio?: boolean;
};

async function brandOf({ id, name }: Space) {
  const { logoPath, headerDisplay } = await spaceMarks(getRepo(), id);
  return { name, logoSrc: logoPath ? siteImageSrc(logoPath) : null, headerDisplay };
}

/** Second row. */
async function OwnMenu({ viewer, site, nameAbove }: { viewer: Viewer; site: NavItem[]; nameAbove: boolean }) {
  const repo = getRepo();
  const [brand, products, library] = await Promise.all([
    brandOf(viewer.space),
    repo.products(viewer.space.id),
    viewer.space.libraryOn ? belongsToSpace(repo, viewer, new Date()) : false,
  ]);
  const offers = (kind: Product['kind']) => products.some((p) => p.kind === kind && p.status === 'published');
  return <SpaceMenu {...brand} nameAbove={nameAbove} links={spaceLinks({ site, programs: offers('program'), clubs: offers('club'), library })} />;
}

export async function SpaceTopBar({ viewer, site, studio = false }: Props) {
  const repo = getRepo();
  const sessions = sessionsEnabled();
  const hub = isHubSpace(viewer.space);
  const organization = await currentOrganization(viewer.space);
  const viewers = await siteViewers(viewer);
  const [main, sharing] = viewers;
  const shared = sharing !== undefined;
  /** Its pages are on this address. */
  const here = hub || shared;
  /** Whose bar it is. */
  const own = shared || studio || !site ? main.space : organization;
  const staff = viewers.some((v) => v && v.role !== null);
  const [brand, theme, unread, dms, section] = await Promise.all([
    brandOf(own),
    spaceTheme(repo, own.id),
    siteUnread(repo, viewers),
    viewer.profile ? unreadDms(repo, viewer, new Date()) : 0,
    viewer.profile ? sectionShell(organization.slug) : null,
  ]);
  const nav = section?.shell.nav ?? null;
  const { viewAs } = viewer;
  const previews = viewAs || staff ? previewChoices(viewAs, hub && !shared) : [];
  const header = (
    <SpaceHeader
      brand={brand}
      brandHref={studio ? '/' : organizationHref(here)}
      look={{ id: theme.look, vars: headerVars(theme) }}
      site={site ? headerLinks({ signedIn: Boolean(viewer.profile), studio, hub: studio ? hub && !shared : here, sections: nav ? sectionLinks(nav) : [] }) : null}
      account={
        viewer.profile
          ? {
              displayName: viewer.displayName,
              avatarSrc: viewer.avatarPath ? siteImageSrc(viewer.avatarPath) : null,
              unread,
              messages: { unread: dms },
              links: accountLinks({ staff, hub: here, moderation: nav?.reports ?? false }),
            }
          : null
      }
      signInHref={sessions ? signInHref : null}
      signOut={sessions ? <SignOutForm /> : null}
      viewAs={previews.length > 0 ? previews.map((to) => <ViewAsSwitch key={to ?? 'back'} to={to} />) : null}
    />
  );
  const { closing } = viewer;
  return (
    <>
      {viewAs ? (
        <ViewAsBanner mode={viewAs}>
          <ViewAsSwitch to={null} />
        </ViewAsBanner>
      ) : null}
      {closing && !shutOut(viewer, new Date()) ? <ClosingNotice name={viewer.space.name} accessUntil={closing.accessUntil} /> : null}
      {header}
      {site && !studio && (shared || !hub) ? <OwnMenu viewer={main} site={site} nameAbove={shared} /> : null}
    </>
  );
}
