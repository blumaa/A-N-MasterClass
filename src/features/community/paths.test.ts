import { expect, it } from 'vitest';
import {
  challengeEntriesCsvHref,
  challengeHref,
  challengesHref,
  channelHref,
  communityHref,
  leaderboardHref,
  meetupHref,
  meetupIcsHref,
  eventsHref,
  membersHref,
  messagesHref,
  dmHref,
  moderationHref,
  reviewTabHref,
  notificationsHref,
  postHref,
  photoSize,
  postPhotoHref,
  attachmentHref,
  studioCommunitiesHref,
  studioCommunityHref,
  studioEventsHref,
  studioMeetupHref,
  studioReportsHref,
} from './paths';

it('builds host-relative community paths', () => {
  expect(communityHref('circle')).toBe('/community/circle');
  expect(channelHref('circle', 'ch-1')).toBe('/community/circle/channels/ch-1');
  expect(postHref('circle', 'p-1')).toBe('/community/circle/posts/p-1');
  expect(reviewTabHref('/moderation', 'reports')).toBe('/moderation');
  expect(reviewTabHref('/moderation', 'hidden')).toBe('/moderation?tab=hidden');
  expect(notificationsHref).toBe('/notifications');
  expect(studioCommunitiesHref).toBe('/studio/communities');
  expect(studioCommunityHref('c-1')).toBe('/studio/communities/c-1');
});

it('sections outside the forum (G30): events, members, messages, moderation', () => {
  expect(eventsHref).toBe('/events');
  expect(meetupHref('m')).toBe('/events/meetups/m');
  expect(meetupIcsHref('m')).toBe('/events/meetups/m/event.ics');
  expect(challengesHref).toBe('/events/challenges');
  expect(challengeHref('x')).toBe('/events/challenges/x');
  expect(challengeEntriesCsvHref('x')).toBe('/events/challenges/x/entries.csv');
  expect(membersHref).toBe('/members');
  expect(leaderboardHref()).toBe('/members/leaderboard');
  expect(leaderboardHref('week')).toBe('/members/leaderboard?period=week');
  expect(messagesHref).toBe('/messages');
  expect(dmHref('t-1')).toBe('/messages/t-1');
  expect(moderationHref).toBe('/moderation');
  expect(studioEventsHref('c-1')).toBe('/studio/communities/c-1/events');
  expect(studioMeetupHref('c-1', 'm')).toBe('/studio/communities/c-1/events/m');
  expect(studioReportsHref('c-1')).toBe('/studio/communities/c-1/reports');
});

it('builds signed file paths', () => {
  expect(postPhotoHref('circle', 'p-1', 'ph-1')).toBe('/community/circle/posts/p-1/photos/ph-1');
  expect(postPhotoHref('circle', 'p-1', 'ph-1', 'thumb')).toBe('/community/circle/posts/p-1/photos/ph-1?size=thumb');
  expect([photoSize('thumb'), photoSize(null), photoSize('huge')]).toEqual(['thumb', 'full', 'full']);
  expect(attachmentHref('circle', 'm-1')).toBe('/community/circle/attachments/m-1');
});
