// Browser paths (host-relative; the proxy adds the space segment). SSOT for coaching links.
export const coachingHref = (product: string): string => `/coaching/${product}`;
export const sessionHref = (product: string, session: string): string => `${coachingHref(product)}/sessions/${session}`;
export const sessionIcsHref = (product: string, session: string): string => `${sessionHref(product, session)}/session.ics`;
/** Studio > Coaching tabs: Sessions (index), Products, Availability, Settings. */
export const studioCoachingHref = '/studio/coaching';
export const studioCoachingProductsHref = `${studioCoachingHref}/products`;
export const studioCoachingAvailabilityHref = `${studioCoachingHref}/availability`;
export const studioCoachingSettingsHref = `${studioCoachingHref}/settings`;
export const studioCoachingProductHref = (product: string): string => `${studioCoachingProductsHref}/${product}`;
/** Start of every session address. */
export const studioSessionsHref = `${studioCoachingHref}/sessions/`;
export const studioSessionHref = (session: string): string => `${studioSessionsHref}${session}`;
/** Platform-host route that starts the Google consent round trip. */
export const googleConnectPath = '/api/google/connect';
