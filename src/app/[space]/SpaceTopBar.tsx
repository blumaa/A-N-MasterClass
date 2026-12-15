// Server side of the space header: viewer's account links, logo, unread count. Used by the public
// side (site links + Library) and Studio (View site only, G0 Kajabi admin), so both share one
// account menu and bell. Community members also get the sections, envelope and Moderation (G30).
import { isHubSpace } from '@/config/platform';
import { spaceMarks } from '@/features/branding/api/branding';
import { unreadCount } from '@/features/community/api/notifications';
import { sectionLinks } from '@/features/community/sections';
import { sessionsEnabled } from '@/lib/auth/session';
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import { getRepo } from '@/lib/data/getRepo';
import type { NavItem } from '@/lib/data/types';
import { signInHref } from '@/lib/routes';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
import { sectionShell } from './sectionShell';
import { SignOutForm } from './SignOutForm';
import { SpaceHeader } from './SpaceHeader';
import { accountLinks, headerLinks } from './topBarLinks';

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
  const [marks, unread, section] = await Promise.all([
    spaceMarks(repo, viewer.space.id),
    unreadCount(repo, viewer),
    viewer.profile ? sectionShell(viewer.space.slug) : null,
  ]);
  const nav = section?.shell.nav ?? null;
  return (
    <SpaceHeader
      spaceName={viewer.space.name}
      logoSrc={marks.logoPath ? siteImageSrc(marks.logoPath) : null}
      headerDisplay={marks.headerDisplay}
      site={site ? headerLinks({ site, signedIn: Boolean(viewer.profile), studio, hub, sections: nav ? sectionLinks(nav) : [] }) : null}
      account={
        viewer.profile
          ? {
              displayName: viewer.displayName,
              avatarSrc: viewer.avatarPath ? siteImageSrc(viewer.avatarPath) : null,
              unread,
              messages: nav?.dms ?? null,
              links: accountLinks({ staff: viewerCan(viewer, 'products.edit'), hub, moderation: nav?.reports ?? false }),
            }
          : null
      }
      signInHref={sessions ? signInHref : null}
      signOut={sessions ? <SignOutForm /> : null}
    />
  );
}
