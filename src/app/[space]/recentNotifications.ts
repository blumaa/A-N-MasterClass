// Contract between the bell popover and its route handler (reads go through a Route Handler:
// Server Functions are for mutations, Next docs "Mutating data").
export const recentNotificationsHref = '/notifications/recent.json';
export const RECENT_LIMIT = 8;

/** JSON shape: dates as ISO strings, links already resolved to hrefs. */
export type RecentNotification = { id: string; text: string; href: string | null; createdAt: string; unread: boolean };
