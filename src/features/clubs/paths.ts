// Browser paths (host-relative; the proxy adds the space segment). SSOT for club links.
export const studioClubsHref = '/studio/clubs';
export const studioClubHref = (clubId: string): string => `${studioClubsHref}/${encodeURIComponent(clubId)}`;
/** Dates of one club meeting. */
export const studioClubMeetingHref = (clubId: string, meetup: string): string => `${studioClubHref(clubId)}/meetings/${encodeURIComponent(meetup)}`;
