// The viewer's notifications, newest first, with mark-all-read. Push settings: Settings > Notifications.
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { ButtonLink } from '@/components/ui/links';
import { Heading, Inline, Stack } from '@/components/ui/mds';
import { markAllReadAction } from '@/features/community/actions';
import { notificationsHref } from '@/features/community/paths';
import { siteFeed } from '@/features/community/api/notifications';
import { NotificationList } from '@/features/community/components/NotificationList';
import { currentViewer } from '@/lib/auth/currentViewer';
import { siteViewers } from '@/lib/auth/siteViewers';
import { getRepo } from '@/lib/data/getRepo';
import { settingsNotificationsHref, signInFor } from '@/lib/routes';
import { notificationHref } from './notificationHref';

export const metadata: Metadata = { title: 'Notifications' };

export default async function NotificationsPage({ params }: PageProps<'/[space]/notifications'>) {
  const viewer = await currentViewer((await params).space);
  if (!viewer) notFound();
  if (!viewer.profile) redirect(signInFor(notificationsHref));
  const items = await siteFeed(getRepo(), await siteViewers(viewer), new Date());
  const linked = items.map((n) => ({ ...n, href: notificationHref(n.link) }));
  return (
    <Stack gap="loose">
      <Inline gap="base" justify="between" wrap>
        <Heading level={1} variant="title">
          Notifications
        </Heading>
        <Inline gap="tight" wrap>
          {items.some((n) => n.unread) ? <ActionForm action={markAllReadAction} fields={{}} submit="Mark all read" inline /> : null}
          <ButtonLink href={settingsNotificationsHref} variant="ghost" size="sm">
            Notification settings
          </ButtonLink>
        </Inline>
      </Inline>
      <NotificationList items={linked} />
    </Stack>
  );
}
