// Platform host routes (proxy rewrites them under /platform). Shared: auth and platform features use them.

/** Super admin and creator area. Its root redirects to the spaces list. */
export const platformAdminHref = '/admin';
export const platformSpacesHref = '/admin/spaces';
export const platformSpaceHref = (slug: string): string => `${platformSpacesHref}/${encodeURIComponent(slug)}`;
/** Outside /admin/spaces so no space slug can shadow it. */
export const platformNewSpaceHref = '/admin/new-space';
/** Studio of a space, signed in there (hand-off). A GET route, so it opens in a new tab. */
export const platformOpenStudioHref = (slug: string): string => `/open-studio/${encodeURIComponent(slug)}`;
export const platformPeopleHref = '/admin/people';
export const platformPersonHref = (id: string): string => `${platformPeopleHref}/${encodeURIComponent(id)}`;
export const platformPasswordHref = '/admin/password';
/** Same shape as a space claim path, served by the platform host. */
export { claimPath as platformClaimPath } from '@/lib/routes';
