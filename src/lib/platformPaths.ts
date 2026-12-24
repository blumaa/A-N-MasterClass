// Platform host routes (proxy rewrites them under /platform). Shared: auth and platform features use them.
/** Discover Kinbaku: the public umbrella page listing every live space. */
export const platformHomeHref = '/';
/** My activity (G33): the person's spaces, programs, clubs and coaching of every space. */
export const platformActivityHref = '/activity';
export const platformActivityCalendarHref = `${platformActivityHref}/calendar`;
export const platformActivityMonthHref = (month: string): string => `${platformActivityCalendarHref}?month=${month}`;
/** Super admin and creator area. Its root redirects to the spaces list. */
export const platformAdminHref = '/admin';
export const platformSpacesHref = '/admin/spaces';
export const platformSpaceHref = (slug: string): string => `${platformSpacesHref}/${encodeURIComponent(slug)}`;
/** Outside /admin/spaces so no space slug can shadow it. */
export const platformNewSpaceHref = '/admin/new-space';
/** Studio of a space, signed in there (hand-off). A GET route, so it opens in a new tab. */
export const platformOpenStudioHref = (slug: string): string => `/open-studio/${encodeURIComponent(slug)}`;
/** A page on a space (`next`), signed in there as the platform's signed-in person (hand-off). */
export const platformOpenHref = (slug: string, next: string): string =>
  `/open/${encodeURIComponent(slug)}?next=${encodeURIComponent(next)}`;
export const platformPeopleHref = '/admin/people';
export const platformPersonHref = (id: string): string => `${platformPeopleHref}/${encodeURIComponent(id)}`;
export const platformSignInHref = '/login';
/** Sign-in that returns to `next` (a platform path) afterwards. */
export const platformSignInFor = (next: string): string => `${platformSignInHref}?next=${encodeURIComponent(next)}`;
export const platformForgotHref = '/forgot';
/** Join Discover Kinbaku free (G29). */
export const platformJoinHref = '/join';
export const platformPasswordHref = '/admin/password';
/** Same shape as a space claim path, served by the platform host. */
export { claimPath as platformClaimPath } from '@/lib/routes';
