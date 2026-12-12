// Platform host routes (proxy rewrites them under /platform). Shared: auth and platform features use them.
/** Root redirects to the spaces list. */
export const platformHomeHref = '/';
export const platformSpacesHref = '/spaces';
export const platformSpaceHref = (slug: string): string => `/spaces/${encodeURIComponent(slug)}`;
/** Outside /spaces so no space slug can shadow it. */
export const platformNewSpaceHref = '/new-space';
/** Studio of a space, signed in there (hand-off). A GET route, so it opens in a new tab. */
export const platformOpenStudioHref = (slug: string): string => `/open-studio/${encodeURIComponent(slug)}`;
export const platformPeopleHref = '/people';
export const platformPersonHref = (id: string): string => `/people/${encodeURIComponent(id)}`;
export const platformSignInHref = '/login';
export const platformForgotHref = '/forgot';
export const platformPasswordHref = '/password';
/** Same shape as a space claim path, served by the platform host. */
export { claimPath as platformClaimPath } from '@/lib/routes';
