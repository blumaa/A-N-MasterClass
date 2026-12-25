// Platform host routes (proxy rewrites them under /platform). Shared: auth and platform features use them.
import { openCommunityAt } from '@/lib/routes';

/** Discover Kinbaku: the public umbrella page listing every live space. */
export const platformDiscoverHref = '/';
/** Home (G35): one signed-in start page over all spaces. */
export const platformHomeHref = '/home';
/** Home as linked from a space (`hub` false: another host, so a hand-off) or from the platform host. */
export const homeHref = (hub: boolean): string => (hub ? platformHomeHref : openCommunityAt(platformHomeHref));
export const platformHomeCalendarHref = `${platformHomeHref}/calendar`;
export const platformHomeMonthHref = (month: string): string => `${platformHomeCalendarHref}?month=${month}`;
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
/** Join that goes on to `next` (a platform path) after the password. */
export const platformJoinFor = (next: string): string => `${platformJoinHref}?next=${encodeURIComponent(next)}`;
export const platformPasswordHref = '/admin/password';
/** Same shape as a space claim path, served by the platform host. */
export { claimPath as platformClaimPath } from '@/lib/routes';
