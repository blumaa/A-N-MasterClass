// Browser paths (host-relative; the proxy adds the space segment). SSOT for community links.
import type { LeaderboardPeriod } from './api/points';
import type { ReviewTab } from './api/review';
/** The space's one community (G29); platform host: the hub community. */
export const communityIndexHref = '/community';
/** On a space: into the Discover Kinbaku community, signed in (G31 hand-off). */
export const openCommunityHref = '/open-community';
/** Same, landing on one community page there (a club's channel). */
export const openCommunityAt = (path: string): string => `${openCommunityHref}?next=${encodeURIComponent(path)}`;
export const communityHref = (community: string): string => `/community/${community}`;
export const channelHref = (community: string, channel: string): string => `/community/${community}/channels/${channel}`;
export const postHref = (community: string, post: string): string => `/community/${community}/posts/${post}`;
/** Signed-file routes: check read access, then redirect to a short-lived URL. */
/** Post photo sizes: `thumb` is the small copy for the feed grid (the route falls back to the photo). */
export type PhotoSize = 'full' | 'thumb';
export const photoSize = (value: string | null): PhotoSize => (value === 'thumb' ? 'thumb' : 'full');
export const postPhotoHref = (community: string, post: string, photo: string, size: PhotoSize = 'full'): string =>
  `${postHref(community, post)}/photos/${photo}${size === 'thumb' ? '?size=thumb' : ''}`;
export const attachmentHref = (community: string, message: string): string => `/community/${community}/attachments/${message}`;
/** A review feed tab on a moderation page (member side or Studio); reports is the default. */
export const reviewTabHref = (reportsPage: string, tab: ReviewTab): string => (tab === 'reports' ? reportsPage : `${reportsPage}?tab=${tab}`);
export const notificationsHref = '/notifications';
export const studioCommunitiesHref = '/studio/communities';
export const studioCommunityHref = (community: string): string => `/studio/communities/${community}`;
// Sections outside the forum (G30): one community per space, so no community segment.
/** Events: the Meetups tab. */
export const eventsHref = '/events';
export const meetupHref = (meetup: string): string => `${eventsHref}/meetups/${meetup}`;
export const meetupIcsHref = (meetup: string): string => `${meetupHref(meetup)}/event.ics`;
export const challengesHref = '/events/challenges';
export const challengeHref = (challenge: string): string => `${challengesHref}/${challenge}`;
export const challengeEntriesCsvHref = (challenge: string): string => `${challengeHref(challenge)}/entries.csv`;
/** Members: the Directory tab. */
export const membersHref = '/members';
/** All-time board without a period. */
export const leaderboardHref = (period?: LeaderboardPeriod): string =>
  `${membersHref}/leaderboard${period && period !== 'all' ? `?period=${period}` : ''}`;
export const messagesHref = '/messages';
export const dmHref = (thread: string): string => `${messagesHref}/${thread}`;
/** Review feed for channel moderators (account menu). */
export const moderationHref = '/moderation';
export const studioEventsHref = (community: string): string => `${studioCommunityHref(community)}/events`;
export const studioReportsHref = (community: string): string => `${studioCommunityHref(community)}/reports`;
/** Studio page of one meetup's occurrences. */
export const studioMeetupHref = (community: string, meetup: string): string => `${studioEventsHref(community)}/${meetup}`;
