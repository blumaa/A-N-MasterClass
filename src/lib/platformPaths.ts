// Platform host routes (proxy rewrites them under /platform). Shared: auth and platform features use them.
export const platformHomeHref = '/';
export const platformSignInHref = '/login';
export const platformSpaceHref = (slug: string): string => `/spaces/${encodeURIComponent(slug)}`;
export const platformPasswordHref = '/password';
/** Same shape as a space claim path, served by the platform host. */
export { claimPath as platformClaimPath } from '@/lib/routes';
