// One club for its pages: the club, and the way into its meetings (null = not joined, not staff).
import { cache } from 'react';
import { clubBySlug } from '@/features/clubs/api/member';
import { clubMeetingHref, clubMeetingIcsHref } from '@/features/clubs/paths';
import { clubScope } from '@/features/community/api/clubMeetings';
import type { MeetupPlace } from '@/features/community/components/Meetups';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

export const loadClub = cache(async (space: string, slug: string) => {
  const viewer = await currentViewer(space);
  const card = viewer && (await clubBySlug(getRepo(), viewer, slug));
  if (!viewer || !card) return null;
  return { viewer, ...card, scope: await clubScope(getRepo(), viewer, card.club.id, new Date()) };
});

/** Club meetings are Discover meetups shown on the club's own pages. */
export const meetingPlace = (slug: string): MeetupPlace => ({
  noun: 'meeting',
  href: (key) => clubMeetingHref(slug, key),
  icsHref: (key) => clubMeetingIcsHref(slug, key),
});
