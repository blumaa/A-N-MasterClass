// Server side of the space header: viewer's account links, logo, unread count. Used by the public
// side (with site links) and Studio (no site links, G0 Kajabi admin), so both share one account menu.
import { spaceMarks } from '@/features/branding/api/branding';
import { unreadCount } from '@/features/community/api/notifications';
import { notificationsHref } from '@/features/community/paths';
import { libraryHref } from '@/features/programs/paths';
import { studioHref } from '@/features/studio/paths';
import { sessionsEnabled } from '@/lib/auth/session';
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import { getRepo } from '@/lib/data/getRepo';
import type { NavItem } from '@/lib/data/types';
import { accountHref, accountSubscriptionsHref, signInHref } from '@/lib/routes';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
import { SignOutForm } from './SignOutForm';
import { SpaceHeader } from './SpaceHeader';

type Props = {
  viewer: Viewer;
  /** Header links; null while the space is hidden from this viewer (name only). */
  site: NavItem[] | null;
};

export async function SpaceTopBar({ viewer, site }: Props) {
  const repo = getRepo();
  const sessions = sessionsEnabled();
  const [marks, unread] = await Promise.all([spaceMarks(repo, viewer.space.id), unreadCount(repo, viewer)]);
  return (
    <SpaceHeader
      spaceName={viewer.space.name}
      logoSrc={marks.logoPath ? siteImageSrc(marks.logoPath) : null}
      site={site}
      account={
        viewer.profile
          ? {
              displayName: viewer.displayName,
              avatarSrc: viewer.avatarPath ? siteImageSrc(viewer.avatarPath) : null,
              unread,
              links: [
                { label: 'Library', href: libraryHref },
                ...(viewerCan(viewer, 'products.edit') ? [{ label: 'Studio', href: studioHref }] : []),
                { label: unread > 0 ? `Notifications (${unread})` : 'Notifications', href: notificationsHref },
                { label: 'Account', href: accountHref },
                { label: 'Subscriptions', href: accountSubscriptionsHref },
              ],
            }
          : null
      }
      signInHref={sessions ? signInHref : null}
      signOut={sessions ? <SignOutForm /> : null}
    />
  );
}
