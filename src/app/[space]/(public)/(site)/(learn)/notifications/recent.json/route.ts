// Newest notifications for the bell popover. 404 for visitors.
import { notificationFeed } from '@/features/community/api/notifications';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { RECENT_LIMIT, type RecentNotification } from '@/app/[space]/recentNotifications';
import { notificationHref } from '../notificationHref';

export async function GET(_req: Request, ctx: RouteContext<'/[space]/notifications/recent.json'>) {
  const viewer = await currentViewer((await ctx.params).space);
  if (!viewer?.profile) return new Response(null, { status: 404 });
  const feed = await notificationFeed(getRepo(), viewer, new Date(), RECENT_LIMIT);
  const items: RecentNotification[] = feed.map((n) => ({
    id: n.id,
    text: n.text,
    href: notificationHref(n.link),
    createdAt: n.createdAt.toISOString(),
    unread: n.unread,
  }));
  return Response.json({ items }, { headers: { 'cache-control': 'no-store' } });
}
