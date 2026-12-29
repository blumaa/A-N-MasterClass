// Pages of an organization (G45), on the address of its hub: front page, Home, joining.
// Linked from a space they live on another host, so they go through the community hand-off.
import { openCommunityAt } from './routes';

/** Front page: every live space of the organization. */
export const frontPageHref = '/';
/** Home (G35): one signed-in start page over all spaces of the organization. */
export const homePath = '/home';
/** Home as linked from the organization itself (`hub`) or from one of its spaces. */
export const homeHref = (hub: boolean): string => (hub ? homePath : openCommunityAt(homePath));
export const homeCalendarHref = `${homePath}/calendar`;
export const homeMonthHref = (month: string): string => `${homeCalendarHref}?month=${month}`;
/** Join free (G29). */
export const joinPath = '/join';
export const joinHref = (hub: boolean): string => (hub ? joinPath : openCommunityAt(joinPath));
/** Join that goes on to `next` (a path there) after the password. */
export const joinFor = (next: string): string => `${joinPath}?next=${encodeURIComponent(next)}`;
/** First visit: choose the name other members see, then `next`. */
export const welcomeFor = (next: string): string => `/welcome?next=${encodeURIComponent(next)}`;
/** A page on a space of the organization (`next`), signed in there as the same person (hand-off). */
export const openSpaceHref = (slug: string, next: string): string =>
  `/open/${encodeURIComponent(slug)}?next=${encodeURIComponent(next)}`;

// Studio pages about the organization (G47, G48).
/** On the hub: its spaces. */
export const studioSpacesHref = '/studio/spaces';
/** On the hub: the mailbox its emails come from. */
export const studioEmailHref = '/studio/email';
/** Who changed what: shared parts on the hub, changes by the platform on a space. */
export const studioHistoryHref = '/studio/history';
/** On a space: how it shows on the front page. */
export const studioFrontPageHref = '/studio/front-page';
