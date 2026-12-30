// Sample life on top of the dev seed: things for sale, a club with meetings, posts, messages, one sale.
// For Storybook screens. Not in the dev seed: e2e journeys start from an empty shop and make these.
import { ALL_GROUP_FEATURES, type Notification, type Offer, type Post } from '../types';
import type { Db } from './db';
import { SEED_IDS } from './seed';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const onTheHour = (d: Date) => new Date(Math.floor(d.getTime() / HOUR) * HOUR);

export const SAMPLE_IDS = {
  /** Joined, holds nothing yet. */
  newcomer: 'user-newcomer',
  club: 'prod-rope-book-club',
  clubGroup: 'group-rope-book-club',
  clubChannel: 'chan-rope-book-club',
  meetup: 'meetup-book-club-1',
  post: 'post-hub-hello',
  thread: 'dm-robin-alexander',
  offer: 'offer-shibari-101',
  coupon: 'coupon-spring',
  audio: 'res-breath-talk',
  /** Closed ten days ago; Kim is a member. */
  closed: 'space-banjo-circle',
} as const;

export function seedSample(db: Db, now: Date = new Date()): Db {
  const at = (ms: number) => new Date(now.getTime() + ms);
  seedNewcomer(db);
  seedAudio(db, at);
  seedShop(db, at);
  seedClub(db, at);
  seedTalk(db, at);
  seedHistory(db, at);
  seedClosed(db, at);
  return db;
}

/** In the Content library, in no step yet. */
function seedAudio(db: Db, at: At): void {
  db.resources.push({
    id: SAMPLE_IDS.audio,
    spaceId: SEED_IDS.alexander,
    kind: 'audio',
    title: 'Breathing before you tie',
    text: null,
    url: null,
    vimeoId: null,
    aspect: null,
    filePath: 'alexander/library/breathing.wav',
    fileSize: 64_044,
    altText: null,
    tags: ['breath'],
    inLibrary: false,
    createdAt: at(-1 * HOUR),
  });
}

/** Triggers write these in the database. */
function seedHistory(db: Db, at: At): void {
  const { hub, alexanderOwner, natashaOwner, platformAdmin } = SEED_IDS;
  const row = { organizationId: hub, spaceId: hub, byPlatform: false, action: 'changed' as const, changes: [] };
  db.changeLog.push(
    { ...row, id: 'change-1', actorId: alexanderOwner, actorName: 'Alexander', what: 'pages', label: 'About', changes: [{ field: 'title', from: 'Us', to: 'About' }], createdAt: at(-2 * DAY) },
    { ...row, id: 'change-2', actorId: natashaOwner, actorName: 'Natasha', action: 'added', what: 'channels', label: 'Questions', createdAt: at(-1 * DAY) },
    { ...row, id: 'change-3', actorId: platformAdmin, actorName: 'Platform owner', byPlatform: true, what: 'space_branding', label: null, changes: [{ field: 'logo_path' }], createdAt: at(-5 * HOUR) },
  );
}

type At = (ms: number) => Date;

/** A client who left (G50): members still have 80 days. */
function seedClosed(db: Db, at: At): void {
  const { closed: organizationId, newcomer: profileId } = SAMPLE_IDS;
  const space = { organizationId, status: 'live' as const, locale: 'en', isTest: false, libraryOn: false, frontPageText: null };
  db.spaces.push({ ...space, id: organizationId, slug: 'banjo-circle', name: 'Banjo Circle' }, { ...space, id: 'space-banjo', slug: 'banjo', name: 'Banjo School' });
  db.products.push({
    id: 'prod-banjo-community',
    spaceId: organizationId,
    kind: 'community',
    slug: 'community',
    title: 'Banjo Circle',
    subtitle: null,
    status: 'published',
    position: 0,
    themeOverride: null,
    certificates: false,
    coverPath: null,
    onFrontPage: true,
  });
  db.personProfiles.push({ organizationId, profileId, displayName: 'Kim', avatarPath: null, bio: null });
  db.spaceProfiles.push({ spaceId: organizationId, profileId });
  db.organizationClosings.push({ organizationId, closedAt: at(-10 * DAY), accessUntil: at(80 * DAY) });
}

function seedNewcomer(db: Db): void {
  const { hub } = SEED_IDS;
  const { newcomer: id } = SAMPLE_IDS;
  db.profiles.push({ id, email: 'kim@example.test', isPlatformAdmin: false });
  db.personProfiles.push({ organizationId: hub, profileId: id, displayName: 'Kim', avatarPath: null, bio: null });
  db.spaceProfiles.push({ spaceId: hub, profileId: id });
}

function seedShop(db: Db, at: At): void {
  const { alexander, natasha, program, patterns, coaching, student } = SEED_IDS;
  const sell = (productId: string, o: Pick<Offer, 'id' | 'slug' | 'title' | 'priceCents'> & Partial<Offer>) => {
    db.offers.push({
      spaceId: alexander,
      description: null,
      currency: 'EUR',
      status: 'published',
      kind: 'one_time',
      billingInterval: null,
      trialDays: null,
      installments: null,
      bumpOfferId: null,
      upsellOfferId: null,
      ...o,
    });
    db.offerProducts.push({ offerId: o.id, productId, accessGroupId: null });
  };
  sell(program, { id: SAMPLE_IDS.offer, slug: 'shibari-101', title: 'Shibari 101', priceCents: 12_000, description: 'Foundations, safety and your first ties.' });
  sell(patterns, { id: 'offer-pattern-pack', slug: 'pattern-pack', title: 'Pattern Pack', priceCents: 2_500 });
  sell(coaching, { id: 'offer-coaching', slug: 'private-coaching', title: 'Private Coaching', priceCents: 30_000 });
  sell('prod-floor-work', { id: 'offer-floor-work', spaceId: natasha, slug: 'floor-work', title: 'Floor Work', priceCents: 9_000 });
  db.coupons.push({
    id: SAMPLE_IDS.coupon,
    spaceId: alexander,
    code: 'SPRING20',
    percentOff: 20,
    amountOffCents: null,
    currency: null,
    maxUses: 50,
    oncePerCustomer: true,
    expiresAt: null,
    active: true,
    offerIds: [SAMPLE_IDS.offer],
    createdAt: at(-4 * DAY),
  });
  db.orders.push({
    id: 'order-robin-101',
    spaceId: alexander,
    offerId: SAMPLE_IDS.offer,
    profileId: student,
    email: 'student@example.test',
    provider: 'fake',
    providerOrderId: 'fake-order-1',
    captureId: 'fake-capture-1',
    status: 'paid',
    amountCents: 12_000,
    couponId: null,
    discountCents: 0,
    bumpOfferId: null,
    bumpCents: 0,
    currency: 'EUR',
    livemode: false,
    waiverVersion: 'sample',
    waiverAcceptedAt: at(-2 * DAY),
    marketingConsent: false,
    createdAt: at(-2 * DAY),
    paidAt: at(-2 * DAY),
  });
}

function seedClub(db: Db, at: At): void {
  const { alexander, hubCommunity: communityId, student } = SEED_IDS;
  const { club, clubGroup, clubChannel, meetup } = SAMPLE_IDS;
  db.products.push({
    id: club,
    spaceId: alexander,
    kind: 'club',
    slug: 'rope-book-club',
    title: 'Rope Book Club',
    subtitle: 'One book a month, read together',
    status: 'published',
    position: 5,
    themeOverride: null,
    certificates: false,
    coverPath: null, onFrontPage: true,
  });
  db.accessGroups.push({ ...ALL_GROUP_FEATURES, id: clubGroup, communityId, title: 'Rope Book Club', isDefault: false, spaceId: alexander, clubId: club });
  db.channels.push({
    id: clubChannel,
    communityId,
    accessGroupId: clubGroup,
    title: 'Rope Book Club',
    kind: 'feed',
    privacy: 'public',
    readOnly: false,
    position: 1,
  });
  db.clubMembers.push({ clubId: club, profileId: student, joinedAt: at(-5 * DAY), emailReminders: true, emailMessages: true, byGrant: false });
  const meeting = (id: string, title: string, days: number) => ({
    id,
    communityId,
    accessGroupId: clubGroup,
    channelId: clubChannel,
    title,
    description: 'Bring one question about this chapter.',
    location: 'https://meet.example.test/book-club',
    timeZone: 'Europe/Berlin',
    startsAt: onTheHour(at(days * DAY)),
    endsAt: onTheHour(at(days * DAY + HOUR)),
    replayVimeoId: null,
    repeat: null,
    createdAt: at(-5 * DAY),
  });
  db.meetups.push(meeting(meetup, 'Chapter one', 3), meeting('meetup-book-club-2', 'Chapter two', 10));
}

function seedTalk(db: Db, at: At): void {
  const { hub, hubCommunity: communityId, hubGeneral, general, alexanderOwner, natashaOwner, student } = SEED_IDS;
  const { post: hello, thread } = SAMPLE_IDS;
  const post = (id: string, channelId: string, authorId: string, body: string, hours: number): Post => ({
    id,
    channelId,
    authorId,
    body,
    pinned: false,
    createdAt: at(-hours * HOUR),
    hiddenAt: null,
    lockedAt: null,
    status: 'published',
  });
  db.posts.push(
    post(hello, hubGeneral, student, 'Hello! I am new here. Which rope is best to start with?', 20),
    post('post-hub-jam', hubGeneral, natashaOwner, 'Open practice evening next Friday. Who is coming?', 6),
    post('post-club-book', SAMPLE_IDS.clubChannel, alexanderOwner, 'What did you take from chapter one?', 9),
    post('post-rope-photo', general, student, 'My first single column tie held all evening.', 12),
  );
  db.comments.push({
    id: 'comment-hub-hello',
    spaceId: hub,
    targetType: 'post',
    targetId: hello,
    parentId: null,
    authorId: alexanderOwner,
    body: 'Welcome! Jute, 6 mm, eight metres long.',
    createdAt: at(-18 * HOUR),
    hiddenAt: null,
  });
  // aId < bId, as in the database.
  db.dmThreads.push({ id: thread, communityId, aId: alexanderOwner, bId: student });
  db.messages.push({
    id: 'msg-dm-1',
    channelId: null,
    threadId: thread,
    authorId: alexanderOwner,
    body: 'See you at the book club on Thursday?',
    attachment: null,
    createdAt: at(-3 * HOUR),
  });
  const notify = (id: string, actorId: string, type: Notification['type'], hours: number): Notification => ({
    id,
    spaceId: hub,
    recipientId: student,
    actorId,
    type,
    postId: hello,
    stepId: null,
    communityId: null,
    createdAt: at(-hours * HOUR),
    readAt: null,
  });
  db.notifications.push(notify('note-1', alexanderOwner, 'comment', 18), notify('note-2', natashaOwner, 'reaction', 5));
}
