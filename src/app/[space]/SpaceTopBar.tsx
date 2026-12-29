// Server side of the space header: viewer's account links, logo, unread count. Used by the public
// side (Home + site links) and Studio (View site only, G0 Kajabi admin), so both share one
// account menu and bell. Signed in: the envelope with the global inbox count (G30). Hub community
// members also get the sections and Moderation (G30); spaces have no community of their own (G31).
// A closed organization (G50) shows its end date above the header.
// Staff get the preview switches (G38); during a preview, a banner with the way back.
import { isHubSpace } from '@/config/platform';
import { spaceMarks } from '@/features/branding/api/branding';
import { unreadDms } from '@/features/community/api/dms';
import { unreadCount } from '@/features/community/api/notifications';
import { sectionLinks } from '@/features/community/sections';
import { belongsToSpace, shutOut } from '@/lib/auth/belongs';
import { sessionsEnabled } from '@/lib/auth/session';
import type { Viewer } from '@/lib/auth/viewer';
import { getRepo } from '@/lib/data/getRepo';
import type { NavItem, Product } from '@/lib/data/types';
import { signInHref } from '@/lib/routes';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
import { sectionShell } from './sectionShell';
import { SignOutForm } from './SignOutForm';
import { SpaceHeader } from './SpaceHeader';
import { ClosingNotice } from './ClosingNotice';
import { ViewAsBanner } from './ViewAsBanner';
import { ViewAsSwitch } from './ViewAsSwitch';
import { accountLinks, headerLinks, previewChoices } from './topBarLinks';

type Props = {
  viewer: Viewer;
  /** Header links; null while the space is hidden from this viewer (name only). */
  site: NavItem[] | null;
  /** Studio shell: a way back to the site instead of site links. */
  studio?: boolean;
};

export async function SpaceTopBar({ viewer, site, studio = false }: Props) {
  const repo = getRepo();
  const sessions = sessionsEnabled();
  const hub = isHubSpace(viewer.space);
  const [marks, unread, dms, section, products, library] = await Promise.all([
    spaceMarks(repo, viewer.space.id),
    unreadCount(repo, viewer),
    viewer.profile ? unreadDms(repo, viewer, new Date()) : 0,
    viewer.profile && hub ? sectionShell(viewer.space.slug) : null,
    site && !studio && !hub ? repo.products(viewer.space.id) : [],
    site && !studio && !hub && viewer.space.libraryOn ? belongsToSpace(repo, viewer, new Date()) : false,
  ]);
  const nav = section?.shell.nav ?? null;
  const offers = (kind: Product['kind']) => products.some((p) => p.kind === kind && p.status === 'published');
  const { viewAs } = viewer;
  const previews = viewAs || viewer.role !== null ? previewChoices(viewAs, hub) : [];
  const header = (
    <SpaceHeader
      spaceName={viewer.space.name}
      logoSrc={marks.logoPath ? siteImageSrc(marks.logoPath) : null}
      headerDisplay={marks.headerDisplay}
      site={site ? headerLinks({ site, signedIn: Boolean(viewer.profile), studio, hub, programs: offers('program'), clubs: offers('club'), library, sections: nav ? sectionLinks(nav) : [] }) : null}
      account={
        viewer.profile
          ? {
              displayName: viewer.displayName,
              avatarSrc: viewer.avatarPath ? siteImageSrc(viewer.avatarPath) : null,
              unread,
              messages: { unread: dms },
              links: accountLinks({ staff: viewer.role !== null, moderation: nav?.reports ?? false }),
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
    </>
  );
}
