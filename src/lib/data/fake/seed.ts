// Dev seed for DATA_SOURCE=fake. Hub space (Discover Kinbaku community), two spaces, staff of each role, one student with a grant,
// a program tree showing every access state (open, step-locked, drip, fixed date).
import { fromPlainText } from '@/lib/doc/doc';
import { DEFAULT_RULES } from '@/lib/scheduling/slots';
import { ALL_GROUP_FEATURES, type Channel, type Resource } from '../types';
import { emptyDb, type Db } from './db';
import { seedMailbox } from './seedMailbox';

const DAY = 86_400_000;

export const SEED_IDS = {
  alexander: 'space-alexander',
  natasha: 'space-natasha',
  hub: 'space-discover',
  hubCommunity: 'prod-discover-kinbaku',
  hubGeneral: 'chan-hub-general',
  hubMembers: 'group-hub-members',
  alexanderOwner: 'user-alexander',
  natashaOwner: 'user-natasha',
  assistant: 'user-assistant',
  student: 'user-student',
  platformAdmin: 'user-platform',
  program: 'prod-shibari-101',
  community: 'prod-community',
  general: 'chan-general',
  announcements: 'chan-announcements',
  lounge: 'chan-lounge',
  members: 'group-members',
  coaching: 'prod-coaching',
  patterns: 'prod-patterns',
} as const;

export function seedDb(now: Date = new Date()): Db {
  const db = emptyDb();
  const ids = SEED_IDS;

  seedMailbox(db, SEED_IDS.hub, 'discover-mail@example.test', now);
  db.spaces.push(
    { id: ids.alexander, organizationId: ids.hub, slug: 'alexander', name: 'Alexander', status: 'live', locale: 'en', isTest: false, libraryOn: false, frontPageText: null },
    { id: ids.natasha, organizationId: ids.hub, slug: 'natasha', name: 'Natasha', status: 'live', locale: 'en', isTest: false, libraryOn: false, frontPageText: null },
    { id: ids.hub, organizationId: ids.hub, slug: 'discover', name: 'Discover Kinbaku', status: 'live', locale: 'en', isTest: false, libraryOn: false, frontPageText: null },
  );
  db.profiles.push(
    { id: ids.alexanderOwner, email: 'alexander@example.test', isPlatformAdmin: false },
    { id: ids.natashaOwner, email: 'natasha@example.test', isPlatformAdmin: false },
    { id: ids.assistant, email: 'assistant@example.test', isPlatformAdmin: false },
    { id: ids.student, email: 'student@example.test', isPlatformAdmin: false },
    // Platform admin owns no space; signs in on the platform host only.
    { id: ids.platformAdmin, email: 'platform@example.test', isPlatformAdmin: true },
  );
  const named = (profileId: string, displayName: string) => ({ organizationId: ids.hub, profileId, displayName, avatarPath: null, bio: null });
  db.personProfiles.push(
    named(ids.alexanderOwner, 'Alexander'),
    named(ids.natashaOwner, 'Natasha'),
    named(ids.assistant, 'Sam (assistant)'),
    named(ids.student, 'Robin (student)'),
  );
  db.spaceProfiles.push(
    // Everyone of an organization is on its hub.
    ...db.personProfiles.map(({ profileId }) => ({ spaceId: ids.hub, profileId })),
    { spaceId: ids.alexander, profileId: ids.alexanderOwner },
    { spaceId: ids.alexander, profileId: ids.assistant },
    { spaceId: ids.alexander, profileId: ids.student },
    { spaceId: ids.natasha, profileId: ids.natashaOwner },
    { spaceId: ids.natasha, profileId: ids.student },
  );
  db.members.push(
    { spaceId: ids.alexander, profileId: ids.alexanderOwner, role: 'owner' },
    { spaceId: ids.alexander, profileId: ids.assistant, role: 'assistant' },
    { spaceId: ids.natasha, profileId: ids.natashaOwner, role: 'owner' },
  );

  db.products.push(
    {
      id: ids.program,
      spaceId: ids.alexander,
      kind: 'program',
      slug: 'shibari-101',
      title: 'Shibari 101',
      subtitle: 'Foundations, safety, first ties',
      status: 'published',
      position: 0,
      themeOverride: null,
      certificates: false,
      coverPath: null, onFrontPage: true,
    },
    {
      id: ids.community,
      spaceId: ids.alexander,
      kind: 'community',
      slug: 'community',
      title: 'Rope Community',
      subtitle: 'Share ties, ask questions',
      status: 'published',
      position: 1,
      themeOverride: null,
      certificates: false,
      coverPath: null, onFrontPage: true,
    },
    {
      id: 'prod-floor-work',
      spaceId: ids.natasha,
      kind: 'program',
      slug: 'floor-work',
      title: 'Floor Work',
      subtitle: null,
      status: 'published',
      position: 0,
      themeOverride: null,
      certificates: false,
      coverPath: null, onFrontPage: true,
    },
  );

  // Content library of Alexander's space, then how Shibari 101 uses it.
  const published = { spaceId: ids.alexander, description: null, status: 'published' as const };
  db.lessons.push(
    { ...published, id: 'lesson-welcome', title: 'Welcome' },
    { ...published, id: 'lesson-basics', title: 'Basics' },
    { ...published, id: 'lesson-week2', title: 'Week two' },
    { ...published, id: 'lesson-live', title: 'Live session replay' },
  );
  const inProgram = (lessonId: string, position: number, extra: Partial<Db['programLessons'][number]> = {}) => ({
    id: `place-${lessonId}`,
    programId: ids.program,
    lessonId,
    position,
    unlockAfterStepId: null,
    unlockQuizPartId: null,
    releaseAfterDays: null,
    releaseAt: null,
    ...extra,
  });
  db.programLessons.push(
    inProgram('lesson-welcome', 0),
    inProgram('lesson-basics', 1, { unlockAfterStepId: 'step-safety' }),
    inProgram('lesson-week2', 2, { releaseAfterDays: 7 }),
    inProgram('lesson-live', 3, { releaseAt: new Date(now.getTime() + 30 * DAY) }),
  );

  const step = (id: string, lessonId: string, title: string, position: number) => {
    db.steps.push({ ...published, id, title });
    db.lessonSteps.push({ id: `place-${id}`, lessonId, stepId: id, position });
  };
  step('step-intro', 'lesson-welcome', 'Introduction', 0);
  step('step-safety', 'lesson-welcome', 'Safety first', 1);
  step('step-single-column', 'lesson-basics', 'Single column tie', 0);
  step('step-double-column', 'lesson-basics', 'Double column tie', 1);
  step('step-week2', 'lesson-week2', 'Putting it together', 0);
  step('step-replay', 'lesson-live', 'Replay', 0);

  // One resource and the block that shows it: part-x holds res-x.
  const block = (name: string, stepId: string, position: number, resource: Pick<Resource, 'kind' | 'title'> & Partial<Resource>, title: string | null = null) => {
    db.resources.push({
      id: `res-${name}`,
      spaceId: ids.alexander,
      text: null,
      url: null,
      vimeoId: null,
      aspect: null,
      filePath: null,
      fileSize: null,
      altText: null,
      tags: [],
      inLibrary: false,
      createdAt: now,
      ...resource,
    });
    db.parts.push({ id: `part-${name}`, stepId, position, title, passPercent: null, resourceId: `res-${name}` });
  };
  block('intro-video', 'step-intro', 0, { kind: 'video', title: 'Welcome video', vimeoId: '76979871', aspect: 16 / 9, tags: ['welcome'] }, 'Welcome');
  block('intro-text', 'step-intro', 1, { kind: 'text', title: 'Welcome text', text: fromPlainText('Welcome to Shibari 101. Watch the video, then tick Complete & Continue.'), tags: ['welcome'] });
  block('safety-text', 'step-safety', 0, { kind: 'text', title: 'Safety rules', text: fromPlainText('Always keep safety shears within reach.'), tags: ['safety'] });
  block('safety-pdf', 'step-safety', 1, { kind: 'document', title: 'Safety checklist (PDF)', filePath: 'shibari-101/safety.pdf', fileSize: 240_000, tags: ['safety'] });
  block('single', 'step-single-column', 0, { kind: 'text', title: 'Single column tie walkthrough', text: fromPlainText('Single column tie walkthrough.') });

  db.grants.push({
    id: 'grant-student-101',
    productId: ids.program,
    profileId: ids.student,
    source: 'manual',
    status: 'active',
    grantedAt: new Date(now.getTime() - 2 * DAY),
    expiresAt: null,
    orderId: null,
    subscriptionId: null,
    accessGroupId: null,
  });

  db.grants.push({
    id: 'grant-student-community',
    productId: ids.community,
    profileId: ids.student,
    source: 'manual',
    status: 'active',
    grantedAt: new Date(now.getTime() - 2 * DAY),
    expiresAt: null,
    orderId: null,
    subscriptionId: null,
    accessGroupId: null,
  });
  db.accessGroups.push({
    id: ids.members,
    communityId: ids.community,
    title: 'Members',
    isDefault: true,
    spaceId: null,
    clubId: null,
    ...ALL_GROUP_FEATURES,
  });
  const channel = (id: string, title: string, position: number, extra: Partial<Channel> = {}): Channel => ({
    id,
    communityId: ids.community,
    accessGroupId: ids.members,
    title,
    kind: 'feed',
    privacy: 'public',
    readOnly: false,
    position,
    ...extra,
  });
  // Hub: free community for every signed-in profile (G29).
  db.products.push({
    id: ids.hubCommunity,
    spaceId: ids.hub,
    kind: 'community',
    slug: 'discover-kinbaku',
    title: 'Discover Kinbaku',
    subtitle: null,
    status: 'published',
    position: 0,
    themeOverride: null,
    certificates: false,
    coverPath: null, onFrontPage: true,
  });
  db.accessGroups.push({ id: ids.hubMembers, communityId: ids.hubCommunity, title: 'Members', isDefault: true, spaceId: null, clubId: null, ...ALL_GROUP_FEATURES });
  db.channels.push(channel(ids.hubGeneral, 'General', 0, { communityId: ids.hubCommunity, accessGroupId: ids.hubMembers }));
  db.channels.push(
    channel(ids.general, 'General', 0),
    channel(ids.announcements, 'Announcements', 1, { readOnly: true }),
    channel(ids.lounge, 'Lounge', 2, { kind: 'chat' }),
  );
  db.messages.push({
    attachment: null,
    id: 'msg-hello',
    channelId: ids.lounge,
    threadId: null,
    authorId: ids.alexanderOwner,
    body: 'Hello everyone, say hi here.',
    createdAt: new Date(now.getTime() - DAY),
  });
  db.posts.push({
    id: 'post-welcome',
    channelId: ids.announcements,
    authorId: ids.alexanderOwner,
    body: 'Welcome to the community! Introduce yourself in General.',
    pinned: true,
    createdAt: new Date(now.getTime() - DAY),
    hiddenAt: null,
    lockedAt: null,
    status: 'published',
  });

  // The dev spaces visibly differ: Natasha has her own colours and letters.
  db.branding.push({
    spaceId: ids.natasha,
    look: 'personal',
    colors: {
      accent: '#2f6b4f',
      'accent-soft': '#dcebe2',
      page: '#f6f3ee',
      card: '#ffffff',
      hairline: '#dedbd4',
      mid: '#86827a',
      ink: '#26302b',
    },
    fontHeading: 'playfair-display',
    fontBody: 'source-sans-3',
    logoPath: null,
    faviconPath: null,
    headerDisplay: 'logo',
  });

  seedCoaching(db, now);
  seedPatternPack(db, now);
  seedContacts(db, now);
  return db;
}

/** Every grant holder is a contact of the grant's space, as checkout makes them (Studio People). */
function seedContacts(db: Db, now: Date) {
  const spaceOf = new Map(db.products.map((p) => [p.id, p.spaceId]));
  const email = new Map(db.profiles.map((p) => [p.id, p.email]));
  const seen = new Set<string>();
  for (const g of db.grants) {
    const spaceId = spaceOf.get(g.productId);
    const key = `${spaceId}:${g.profileId}`;
    if (!spaceId || seen.has(key)) continue;
    seen.add(key);
    db.contacts.push({
      spaceId,
      email: email.get(g.profileId) ?? '',
      profileId: g.profileId,
      marketingConsent: false,
      consentAt: null,
      consentSource: null,
      createdAt: new Date(now.getTime() - 2 * DAY),
    });
  }
}

/** 1:1 coaching product with three sessions, the student holds it, weekday 9-5 Berlin. */
function seedCoaching(db: Db, now: Date): void {
  const ids = SEED_IDS;
  db.products.push({
    id: ids.coaching,
    spaceId: ids.alexander,
    kind: 'coaching',
    slug: 'private-coaching',
    title: 'Private Coaching',
    subtitle: 'Three 1:1 sessions',
    status: 'published',
    position: 2,
    themeOverride: null,
    certificates: false,
    coverPath: null, onFrontPage: true,
  });
  db.coachingPrograms.push({
    productId: ids.coaching,
    kind: 'one_on_one',
    sessionMinutes: 60,
    sessionsIncluded: 3,
    location: 'https://meet.example.test/alexander',
  });
  db.coachSettings.push({
    spaceId: ids.alexander,
    timeZone: 'Europe/Berlin',
    bufferBeforeMin: 0,
    bufferAfterMin: 15,
    minNoticeMin: 12 * 60,
    windowDays: 14,
    cancelCutoffHours: 24,
  });
  db.availabilityRules.push(
    ...DEFAULT_RULES.map((r) => ({ ...r, id: `avail-${r.weekday}`, spaceId: ids.alexander })),
  );
  db.grants.push({
    id: 'grant-student-coaching',
    productId: ids.coaching,
    profileId: ids.student,
    source: 'manual',
    status: 'active',
    grantedAt: new Date(now.getTime() - 2 * DAY),
    expiresAt: null,
    orderId: null,
    subscriptionId: null,
    accessGroupId: null,
  });
}

/** A second, still empty program, held by the student. */
function seedPatternPack(db: Db, now: Date): void {
  const { alexander: spaceId, patterns: id, student: profileId } = SEED_IDS;
  db.products.push({
    id,
    spaceId,
    kind: 'program',
    slug: 'pattern-pack',
    title: 'Pattern Pack',
    subtitle: 'Printable tie diagrams',
    status: 'published',
    position: 4,
    themeOverride: null,
    certificates: false,
    coverPath: null, onFrontPage: true,
  });
  db.grants.push({
    id: `grant-student-${id}`,
    productId: id,
    profileId,
    source: 'manual',
    status: 'active',
    grantedAt: new Date(now.getTime() - 2 * DAY),
    expiresAt: null,
    orderId: null,
    subscriptionId: null,
    accessGroupId: null,
  });
}
