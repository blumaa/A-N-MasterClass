// Browser paths (host-relative; the proxy adds the space segment). SSOT for club links.
/** Published clubs of a space, for members and visitors. */
export const clubsHref = '/clubs';
export const clubHref = (slug: string): string => `${clubsHref}/${encodeURIComponent(slug)}`;
/** Club page showing one calendar month (YYYY-MM). */
export const clubMonthHref = (slug: string, month: string): string => `${clubHref(slug)}?month=${month}`;
export const clubMeetingHref = (slug: string, meeting: string): string => `${clubHref(slug)}/meetings/${encodeURIComponent(meeting)}`;
export const clubMeetingIcsHref = (slug: string, meeting: string): string => `${clubMeetingHref(slug, meeting)}/event.ics`;
export const studioClubsHref = '/studio/clubs';
export const studioClubHref = (clubId: string): string => `${studioClubsHref}/${encodeURIComponent(clubId)}`;
export const studioClubMembersHref = (clubId: string): string => `${studioClubHref(clubId)}/members`;
export const studioClubEmailHref = (clubId: string): string => `${studioClubHref(clubId)}/email`;
export const studioClubSettingsHref = (clubId: string): string => `${studioClubHref(clubId)}/settings`;
/** Meetings calendar on one month (YYYY-MM), with a dialog open: new meeting on a day, one date (`edit`), or a whole meeting (`series`). */
export const studioClubMonthHref = (clubId: string, month: string, open: { add?: string; edit?: string; series?: string } = {}): string =>
  `${studioClubHref(clubId)}?${new URLSearchParams({ month, ...open })}`;
/** On the platform host: turn one kind of club email off, no sign-in (signed token). */
export const clubUnsubscribeHref = (token: string): string => `/unsubscribe?token=${encodeURIComponent(token)}`;
/** Same by one POST, for the unsubscribe button of mail programs. */
export const clubUnsubscribeApiPath = '/api/club-emails/unsubscribe';
export const clubUnsubscribeApiHref = (token: string): string => `${clubUnsubscribeApiPath}?token=${encodeURIComponent(token)}`;
