'use client';
// Bell in the top bar: opens a popover with the newest notifications (G0 Kajabi). The list loads
// when opened and again when the unread count changes while open (mark all read refreshes it).
import { useEffect, useRef, useState } from 'react';
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { AppLink } from '@/components/ui/links';
import { Badge, Button, Icon, Popover, PopoverBody, Text } from '@/components/ui/mds';
import { markAllReadAction } from '@/features/community/actions';
import { NotificationList } from '@/features/community/components/NotificationList';
import { notificationsHref } from '@/features/community/paths';
import { recentNotificationsHref, type RecentNotification } from './recentNotifications';
import styles from './NotificationBell.module.css';

type Loaded = { items: RecentNotification[] } | { error: true };

export function NotificationBell({ unread }: { unread: number }) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    let live = true;
    fetch(recentNotificationsHref, { cache: 'no-store' })
      .then(async (res) => (res.ok ? ((await res.json()) as { items: RecentNotification[] }) : { error: true as const }))
      .catch(() => ({ error: true as const }))
      .then((result) => live && setLoaded(result));
    return () => {
      live = false;
    };
  }, [open, unread]);

  return (
    <span className={styles.bell}>
      <Button
        ref={anchor}
        variant="ghost"
        size="sm"
        iconOnly
        aria-expanded={open}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="bell" />
      </Button>
      {unread > 0 ? (
        <span className={styles.count} aria-hidden="true">
          <Badge tone="danger">{unread > 99 ? '99+' : unread}</Badge>
        </span>
      ) : null}
      <Popover open={open} onClose={close} anchorRef={anchor} label="Notifications" placement="bottom-end" className={styles.popover}>
        <PopoverBody>
          <div className={styles.panel}>
            <div className={styles.head}>
              <Text variant="note" tone="muted">
                Notifications
              </Text>
              {loaded && 'items' in loaded && loaded.items.some((n) => n.unread) ? (
                <ActionForm action={markAllReadAction} fields={{}} submit="Mark all read" variant="ghost" inline />
              ) : null}
            </div>
            {/* A click on any link inside navigates; close so the panel does not linger. */}
            <div className={styles.list} onClick={close}>
              {loaded === null ? (
                <Text variant="note" tone="muted">
                  Loading…
                </Text>
              ) : 'error' in loaded ? (
                <Text variant="note" tone="danger">
                  Could not load notifications.
                </Text>
              ) : (
                <NotificationList items={loaded.items.map((n) => ({ ...n, createdAt: new Date(n.createdAt) }))} />
              )}
            </div>
            <span onClick={close}>
              <AppLink href={notificationsHref}>View all</AppLink>
            </span>
          </div>
        </PopoverBody>
      </Popover>
    </span>
  );
}
