// Absolute origin of the current request, for URLs shown to people outside the app
// (e.g. the PayPal webhook URL). Proxies set x-forwarded-proto; local dev runs plain http.
import { requestHost } from './requestHost';

const LOCAL = /(^|\.)localhost(:\d+)?$/;

export function requestOrigin(host: string, forwardedProto: string | null): string {
  const proto = forwardedProto ?? (LOCAL.test(host) ? 'http' : 'https');
  return `${proto}://${host}`;
}

/** requestOrigin read straight from request headers (host via requestHost). */
export function headersOrigin(headers: Pick<Headers, 'get'>): string {
  return requestOrigin(requestHost(headers) ?? '', headers.get('x-forwarded-proto'));
}

/**
 * Platform origin seen from a space origin: same protocol and port (dev runs every host on one
 * port), host name = platform host. Used for the fixed OAuth callback (one per platform).
 */
export function platformOrigin(spaceOrigin: string, platformHost: string): string {
  const url = new URL(spaceOrigin);
  url.hostname = platformHost;
  return url.origin;
}

/** Default address of a space (G17): `<slug>.<platform host>`, same protocol and port as the platform origin. */
export function spaceOrigin(platformOrigin: string, slug: string): string {
  const url = new URL(platformOrigin);
  url.hostname = `${slug}.${url.hostname}`;
  return url.origin;
}

/** vercel.app hosts cannot carry a wildcard, so `<slug>.<platform host>` only resolves on an own domain. */
const servesSubdomains = (host: string): boolean => !host.endsWith('.vercel.app');

/**
 * Public address of a space (G17): its primary domain, else `<slug>.<platform host>` when the
 * platform host serves subdomains, else null (no address yet: a super admin attaches a domain).
 */
export function spaceAddress(platformOrigin: string, slug: string, primaryHost: string | null): string | null {
  const url = new URL(platformOrigin);
  if (primaryHost) return `${url.protocol}//${primaryHost}`;
  return servesSubdomains(url.hostname) ? spaceOrigin(platformOrigin, slug) : null;
}
