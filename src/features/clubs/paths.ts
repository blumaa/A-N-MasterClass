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
/** Dates of one club meeting. */
export const studioClubMeetingHref = (clubId: string, meetup: string): string => `${studioClubHref(clubId)}/meetings/${encodeURIComponent(meetup)}`;
