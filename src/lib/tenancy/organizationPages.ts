// Pages of the organization when it shares one address with its space (G55). Every other page is the space's. Pure.
const PAGES = ['/home', '/join', '/welcome', '/unsubscribe', '/open', '/community', '/events', '/members', '/messages', '/moderation', '/studio/spaces', '/studio/email'];

/** One Community group in Studio: the list itself is the space's page. */
const GROUP_PAGE = '/studio/communities/';

export const isOrganizationPage = (pathname: string): boolean =>
  PAGES.some((page) => pathname === page || pathname.startsWith(`${page}/`)) || (pathname.startsWith(GROUP_PAGE) && pathname.length > GROUP_PAGE.length);
