// Host-relative browser paths that more than one feature links to (the proxy adds the space
// segment). Feature-only paths stay in that feature's paths.ts.
/** "Yours" and "Also available" on the space page. */
export const SPACE_OFFERS_ID = 'offers';
/** Member library of a space (G39). */
export const libraryHref = '/library';
export const spaceOffersHref = `/#${SPACE_OFFERS_ID}`;
/** Studio home (G1): space admin. Studio's own sub-paths stay in features/studio/paths.ts. */
export const studioHref = '/studio';
export const signInHref = '/login';
export const devSignInHref = '/dev/login';
/** Dev sign-in, then back to `next`. */
export const devSignInFor = (next: string | null): string => (next ? `${devSignInHref}?next=${encodeURIComponent(next)}` : devSignInHref);
/** Member settings (G0 Kajabi: avatar menu > Settings). Lands on the first tab. */
export const settingsHref = '/settings';
export const settingsProfileHref = '/settings/profile';
export const settingsAccountHref = '/settings/account';
export const settingsNotificationsHref = '/settings/notifications';
export const settingsBillingHref = '/settings/billing';
export const setPasswordHref = '/settings/password';
/** Set a password, then on to `next` (a path on this site). */
export const setPasswordFor = (next: string): string => `${setPasswordHref}?next=${encodeURIComponent(next)}`;
/** Member data export (G25): JSON download of the viewer's data in this space. */
export const accountDataHref = '/settings/account/data.json';
/** One-time claim link (G4): signs the owner of the token in on its space, then on to `next` after the password. */
export const claimPath = (token: string, next: string | null = null): string =>
  `/claim/${encodeURIComponent(token)}${next ? `?next=${encodeURIComponent(next)}` : ''}`;
/** Sample data only: every email the app would have sent. */
export const devMailHref = '/dev/mail';
/** Hand-off (G2): signs the token's owner in on this site, then opens `next`. */
export const handoffPath = (token: string, next: string): string =>
  `/handoff?token=${encodeURIComponent(token)}&next=${encodeURIComponent(next)}`;
/** GET routes that mint a one-time sign-in token: `/open/…`, `/open-studio/…` (platform), `/open-community` (space).
 *  Links to them must be plain <a>: next/link prefetches, and each prefetch would mint one. */
export const isHandoffLink = (href: string): boolean => /^\/open(-studio|-community)?(?=[/?]|$)/.test(href);
/** On a space: into the community of its organization, signed in (G31 hand-off). */
export const openCommunityHref = '/open-community';
/** Same, landing on any path of the platform host (a club's group, Home, Join). */
export const openCommunityAt = (path: string): string => `${openCommunityHref}?next=${encodeURIComponent(path)}`;
/** Sign-in page that returns to `next` (a path on this site) after signing in. */
export const signInFor = (next: string): string => `${signInHref}?next=${encodeURIComponent(next)}`;
/** Forgot password: same path on every host. */
export const forgotHref = '/forgot';
/** A path on this site to return to, else null (never another host: no open redirect). */
export const safeNext = (raw: FormDataEntryValue | string | string[] | null | undefined): string | null =>
  typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//') && !raw.startsWith('/\\') ? raw : null;
