// Dev seed: a second organization (G45), unconnected to Discover. Robin is in both, under another name.
// Kept out of seedDb so DAL tests start from one organization.
import { ALL_GROUP_FEATURES, type Product } from '../types';
import type { Db } from './db';
import { SEED_IDS } from './seed';
import { seedLook } from './seedLook';
import { seedMailbox } from './seedMailbox';

const DAY = 86_400_000;

export const FIDDLE_IDS = {
  organization: 'space-old-time-fiddle',
  space: 'space-fiddle',
  owner: 'user-fiddle',
  community: 'prod-fiddle-community',
  members: 'group-fiddle-members',
  general: 'chan-fiddle-general',
  program: 'prod-fiddle-basics',
  club: 'prod-tune-club',
} as const;

const GREEN = { accent: '#2f6b4f', 'accent-soft': '#dcebe2', page: '#f8faf6', card: '#ffffff', hairline: '#dde4da', mid: '#6f7a70', ink: '#1f2a24' };

export function seedFiddle(db: Db, now: Date = new Date()): Db {
  const ids = FIDDLE_IDS;
  const { student } = SEED_IDS;
  const yesterday = new Date(now.getTime() - DAY);
  const live = { organizationId: ids.organization, status: 'live' as const, locale: 'en', isTest: false, libraryOn: false, frontPageText: null };
  db.spaces.push(
    { ...live, id: ids.organization, slug: 'old-time-fiddle', name: 'Old-Time Fiddle' },
    { ...live, id: ids.space, slug: 'fiddle', name: 'Fiddle School' },
  );
  db.profiles.push({ id: ids.owner, email: 'fiddle@example.test', isPlatformAdmin: false });
  for (const [profileId, displayName] of [[ids.owner, 'Fern (fiddle)'], [student, 'Rob the fiddler']] as const) {
    db.personProfiles.push({ organizationId: ids.organization, profileId, displayName, avatarPath: null, bio: null });
    db.spaceProfiles.push({ spaceId: ids.organization, profileId }, { spaceId: ids.space, profileId });
  }
  db.members.push({ spaceId: ids.space, profileId: ids.owner, role: 'owner' });

  for (const spaceId of [ids.organization, ids.space]) seedLook(db, spaceId, 'tiles', GREEN);
  seedMailbox(db, ids.organization, 'fiddle-mail@example.test', now);

  const product = (p: Pick<Product, 'id' | 'spaceId' | 'kind' | 'slug' | 'title'> & Partial<Product>): Product => ({
    subtitle: null,
    status: 'published',
    position: 0,
    themeOverride: null,
    certificates: false,
    coverPath: null, onFrontPage: true,
    ...p,
  });
  db.products.push(
    product({ id: ids.community, spaceId: ids.organization, kind: 'community', slug: 'community', title: 'Old-Time Fiddle' }),
    product({ id: ids.program, spaceId: ids.space, kind: 'program', slug: 'fiddle-basics', title: 'Fiddle Basics', subtitle: 'First tunes by ear' }),
    product({ id: ids.club, spaceId: ids.space, kind: 'club', slug: 'tune-club', title: 'Tune Club', subtitle: 'One tune a week', position: 1 }),
  );
  db.lessons.push({ spaceId: ids.space, description: null, status: 'published', id: 'lesson-fiddle', title: 'Holding the bow' });
  db.programLessons.push({
    id: 'place-lesson-fiddle',
    programId: ids.program,
    lessonId: 'lesson-fiddle',
    position: 0,
    unlockAfterStepId: null,
    unlockQuizPartId: null,
    releaseAfterDays: null,
    releaseAt: null,
  });
  db.steps.push({ spaceId: ids.space, description: null, status: 'published', id: 'step-fiddle', title: 'Relax the hand' });
  db.lessonSteps.push({ id: 'place-step-fiddle', lessonId: 'lesson-fiddle', stepId: 'step-fiddle', position: 0 });
  db.grants.push({
    id: 'grant-student-fiddle',
    productId: ids.program,
    profileId: student,
    source: 'manual',
    status: 'active',
    grantedAt: yesterday,
    expiresAt: null,
    orderId: null,
    subscriptionId: null,
    accessGroupId: null,
  });

  const group = { communityId: ids.community, ...ALL_GROUP_FEATURES };
  db.accessGroups.push(
    { ...group, id: ids.members, title: 'Members', isDefault: true, spaceId: null, clubId: null },
    { ...group, id: 'group-tune-club', title: 'Tune Club', isDefault: false, spaceId: ids.space, clubId: ids.club },
  );
  const feed = { communityId: ids.community, kind: 'feed' as const, privacy: 'public' as const, readOnly: false };
  db.channels.push(
    { ...feed, id: ids.general, accessGroupId: ids.members, title: 'General', position: 0 },
    { ...feed, id: 'chan-tune-club', accessGroupId: 'group-tune-club', title: 'Tune Club', position: 1 },
  );
  db.posts.push({
    id: 'post-fiddle-hello',
    channelId: ids.general,
    authorId: ids.owner,
    body: 'Which tune are you working on this week?',
    pinned: false,
    createdAt: yesterday,
    hiddenAt: null,
    lockedAt: null,
    status: 'published',
  });
  return db;
}
