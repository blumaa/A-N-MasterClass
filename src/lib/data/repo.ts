// Data port. Raw reads/writes, no authorization: the DAL (features/*/api) checks
// capabilities + step access before calling. Supabase adapter adds RLS as second wall.
import type { StaffRole } from '@/lib/auth/capabilities';
import type { ContentRepo } from './contentRepo';
import type {
  OrganizationPerson,
  RosterEntry,
  AccountState,
  SpaceOwner,
  AccessGroup,
  AvailabilityOverride,
  AvailabilityRule,
  CalendarConnection,
  CoachingProgram,
  CoachingSession,
  CoachSettings,
  SessionNote,
  Challenge,
  ChallengeEntry,
  GroupFeature,
  Meetup,
  MeetupOccurrence,
  MeetupRsvp,
  PointTotal,
  Block,
  Channel,
  CommunitySettings,
  DmRead,
  DmThread,
  Message,
  OfferItem,
  ClaimToken,
  OrganizationClosing,
  OrganizationMail,
  ClubEmail,
  ClubEmailChoices,
  ClubMember,
  ClubReminder,
  Comment,
  CommentTarget,
  Contact,
  Coupon,
  Grant,
  Member,
  NewStaff,
  NewPerson,
  StaffEntry,
  Notification,
  NotificationType,
  Offer,
  Order,
  OrderProvider,
  ProviderPlan,
  RecurringProvider,
  Subscription,
  SubscriptionPayment,
  Page,
  PublishedPage,
  PageVersion,
  PageKind,
  PaymentCredentials,
  PaymentEnv,
  ModerationLogEntry,
  ChangeLogEntry,
  NewPostPhoto,
  Post,
  PostPhoto,
  Product,
  Profile,
  PushMute,
  PushSubscription,
  Certificate,
  SharedCertificate,
  QuizAttempt,
  QuizQuestion,
  Reaction,
  Report,
  ReportStatus,
  ReactionTarget,
  SiteNav,
  Space,
  SpaceBranding,
  SpaceDomain,
  NewSpaceProfile,
  PersonProfile,
  SpaceProfile,
} from './types';

export type * from './contentRepo';

export type NewProduct = Pick<Product, 'spaceId' | 'kind' | 'slug' | 'title'>;
export type ProductPatch = Partial<Pick<Product, 'slug' | 'title' | 'subtitle' | 'status' | 'themeOverride' | 'certificates' | 'coverPath' | 'onFrontPage'>>;
/** questionId null: new question at the end. Options replace the old ones in order. */
export type QuizQuestionInput = {
  partId: string;
  questionId: string | null;
  prompt: string;
  options: { label: string; correct: boolean }[];
};
export type NewGrant = Pick<Grant, 'productId' | 'profileId' | 'source'> & {
  orderId?: string | null;
  subscriptionId?: string | null;
  accessGroupId?: string | null;
};

export type NewPage = Pick<Page, 'spaceId' | 'kind' | 'slug' | 'title'>;
export type PagePatch = Partial<
  Pick<Page, 'slug' | 'title' | 'isHome' | 'legalKind' | 'seoTitle' | 'seoDescription' | 'draft' | 'published' | 'publishedAt'>
>;
export type NewPageVersion = Omit<PageVersion, 'id'>;

export type NewOffer = Pick<Offer, 'spaceId' | 'slug' | 'title' | 'priceCents' | 'currency'>;
export type OfferPatch = Partial<
  Pick<
    Offer,
    | 'slug'
    | 'title'
    | 'description'
    | 'priceCents'
    | 'currency'
    | 'status'
    | 'bumpOfferId'
    | 'upsellOfferId'
    | 'kind'
    | 'billingInterval'
    | 'trialDays'
    | 'installments'
  >
>;
type OrderExtras = 'couponId' | 'discountCents' | 'bumpOfferId' | 'bumpCents';
/** Extras default to none (null / 0). */
export type NewOrder = Omit<Order, 'id' | 'profileId' | 'captureId' | 'status' | 'paidAt' | OrderExtras> &
  Partial<Pick<Order, OrderExtras>>;
export type NewCoupon = Omit<Coupon, 'id' | 'createdAt'>;
export type CouponPatch = Partial<Omit<Coupon, 'id' | 'spaceId' | 'createdAt'>>;
/** Paid uses of a coupon: all buyers, and the given email. */
export type CouponUses = { total: number; byEmail: number };
/** Starts pending, no buyer, no payments. */
export type NewSubscription = Omit<
  Subscription,
  'id' | 'profileId' | 'status' | 'paymentsMade' | 'currentPeriodEnd' | 'endedAt' | 'createdAt'
>;
export type SubscriptionPatch = Partial<Pick<Subscription, 'profileId' | 'status' | 'currentPeriodEnd' | 'endedAt'>>;
export type NewSubscriptionPayment = Pick<SubscriptionPayment, 'subscriptionId' | 'saleId' | 'amountCents' | 'paidAt'>;
export type OrderPatch = Partial<Pick<Order, 'profileId' | 'captureId' | 'status' | 'paidAt'>>;
/** consent null = leave marketing consent as it is (never withdrawn by a purchase). */
export type ContactUpsert = {
  spaceId: string;
  email: string;
  profileId: string | null;
  consent: { source: string; at: Date } | null;
};

export type NewAccessGroup = Pick<AccessGroup, 'communityId' | 'title'> & { isDefault?: boolean; spaceId?: string | null };
export type AccessGroupPatch = Partial<Pick<AccessGroup, 'title' | GroupFeature>>;
/** Fields left out stay as stored; pointValues merge per reason. */
export type CommunitySettingsPatch = Partial<Omit<CommunitySettings, 'communityId'>>;
export type NewChallenge = Omit<Challenge, 'id'>;
export type ChallengePatch = Partial<Pick<Challenge, 'title' | 'description' | 'prize' | 'startsAt' | 'endsAt' | 'showBeforeStart'>>;
export type NewMeetup = Omit<Meetup, 'id' | 'replayVimeoId'>;
export type MeetupPatch = Partial<
  Pick<Meetup, 'channelId' | 'title' | 'description' | 'location' | 'timeZone' | 'startsAt' | 'endsAt' | 'replayVimeoId' | 'repeat'>
>;
/** Kind and group are fixed once created: posts or messages and private members depend on them. */
export type NewChannel = Pick<Channel, 'communityId' | 'accessGroupId' | 'title' | 'kind' | 'privacy' | 'readOnly'>;
export type ChannelPatch = Partial<Pick<Channel, 'title' | 'privacy' | 'readOnly'>>;
export type NewMessage = Pick<Message, 'channelId' | 'threadId' | 'authorId' | 'body' | 'createdAt'> & {
  attachment?: Message['attachment'];
};
export type MessageWhere = { channelId: string } | { threadId: string };
export type NewReport = Pick<Report, 'targetType' | 'targetId' | 'reason' | 'createdAt'> & { reporterId: string };
export type ReportResolution = { status: Exclude<ReportStatus, 'open'>; resolvedBy: string; resolvedAt: Date };
export type NewPost = Pick<Post, 'channelId' | 'authorId' | 'body' | 'createdAt'>;
export type PostPatch = Partial<Pick<Post, 'pinned' | 'hiddenAt' | 'lockedAt' | 'status'>>;
export type NewModerationLog = Omit<ModerationLogEntry, 'id' | 'communityId' | 'channelId'> & { actorId: string };
export type NewComment = Pick<Comment, 'spaceId' | 'targetType' | 'targetId' | 'parentId' | 'authorId' | 'body' | 'createdAt'>;
export type CommentPatch = Partial<Pick<Comment, 'hiddenAt'>>;
export type NewNotification = Omit<Notification, 'id' | 'readAt'>;

export type NewAvailabilityRule = Omit<AvailabilityRule, 'id'>;
export type NewAvailabilityOverride = Omit<AvailabilityOverride, 'id'>;
export type NewCoachingSession = Omit<CoachingSession, 'id' | 'status' | 'googleEventId' | 'cancelledAt'>;
export type CoachingSessionPatch = Partial<
  Pick<CoachingSession, 'title' | 'startsAt' | 'endsAt' | 'location' | 'agenda' | 'status' | 'cancelledAt' | 'googleEventId'>
>;
/** Sessions of one space, optionally narrowed to a product and/or a client. */
export type SessionWhere = { spaceId: string; productId?: string; clientId?: string };

export type NewSpace = { organizationId: string; slug: string; name: string; isTest: boolean };
/** firstSpaceId moves out of its organization into the new one. */
export type NewOrganization = { slug: string; name: string; firstSpaceId?: string };
export type SpacePatch = Partial<Pick<Space, 'name' | 'status' | 'libraryOn' | 'frontPageText'>>;

/** One member's data in one space (G25 export): JSON keys as in member_space_data. */
export type MemberSpaceData = Record<string, unknown>;
/** Result of erasing a member from a space: whether no space is left. DB triggers queue the member's files. */
export type ErasedMember = { lastSpace: boolean };

export type Direction = 'up' | 'down';
export type Reorderable = 'program_lessons' | 'lesson_steps' | 'parts' | 'channels';

export interface Repo extends ContentRepo {
  // tenancy
  spaceBySlug(slug: string): Promise<Space | null>;
  spaceById(id: string): Promise<Space | null>;
  /** Spaces of one organization by name, without the organization itself (its hub space). */
  organizationSpaces(organizationId: string): Promise<Space[]>;
  /** Space a custom host is attached to (space_domains), else null. Host compared lowercased. */
  spaceByHost(host: string): Promise<Space | null>;
  profile(id: string): Promise<Profile | null>;
  /** Unknown ids are left out. RLS: own row; everyone for the service repo. */
  profilesByIds(ids: readonly string[]): Promise<Profile[]>;
  member(spaceId: string, profileId: string): Promise<Member | null>;
  /** Staff of a space. */
  members(spaceId: string): Promise<Member[]>;
  /** People of a space. */
  spaceProfiles(spaceId: string): Promise<SpaceProfile[]>;
  /** Null for someone who is not in the organization. */
  personProfile(organizationId: string, profileId: string): Promise<PersonProfile | null>;
  /** Organizations the person belongs to. Someone else's: service repo only (RLS). */
  organizationsOf(profileId: string): Promise<string[]>;
  /** Email compared lowercased (citext in SQL). */
  profileByEmail(email: string): Promise<Profile | null>;
  /** OWES: Supabase auth.admin.createUser (profile row follows by trigger). */
  createProfile(email: string): Promise<Profile>;
  /** Puts a person in a space and its organization. displayName counts only for someone with no name there yet. */
  ensureSpaceProfile(row: NewSpaceProfile): Promise<void>;
  /** Insert or update. Throws ConstraintError(FILE_OUTSIDE_FOLDER) for an avatar outside the person's folder. */
  savePersonProfile(row: PersonProfile): Promise<PersonProfile>;
  /** Everything the member wrote or holds in the space (G25 export). */
  memberSpaceData(spaceId: string, profileId: string): Promise<MemberSpaceData>;
  /** Removes the member from the space; orders and subscriptions stay without the profile. Owner throws. */
  eraseMemberSpace(spaceId: string, profileId: string): Promise<ErasedMember>;
  /** Same for every space of the organization, its community and the profile there. Owner of one of them throws. */
  eraseMemberOrganization(organizationId: string, profileId: string): Promise<ErasedMember>;
  /** OWES: Supabase auth.admin.deleteUser (profile row cascades). */
  deleteAccount(profileId: string): Promise<void>;

  // platform admin (G1): spaces, owners, domains
  /** Every space, ordered by name. */
  spaces(): Promise<Space[]>;
  /** New space starts as draft with the default locale. */
  createSpace(input: NewSpace): Promise<Space>;
  updateSpace(id: string, patch: SpacePatch): Promise<Space>;
  /** Platform admin only: new organization with its community (SQL create_organization). Returns its id. */
  createOrganization(input: NewOrganization): Promise<string>;
  /** Platform admin only: the space joins another organization; its people come along, community posts stay. */
  moveSpace(spaceId: string, organizationId: string): Promise<void>;
  /** Insert a staff row; ConstraintError when the profile is already staff of the space. */
  addMember(row: Member): Promise<void>;
  /** Platform admins ordered by email. Empty unless the caller is one (RLS). */
  platformPeople(): Promise<Profile[]>;
  /**
   * Makes the account with this email a platform admin, or takes that away (SQL set_platform_role).
   * Null = no account. ConstraintError(SELF_ROLE) when actorId is that account. Live DB uses auth.uid(), not actorId.
   */
  setPlatformAdmin(input: { email: string; isAdmin: boolean; actorId: string }): Promise<string | null>;
  /** An admin of the organization (or a platform admin) makes a draft space there and becomes its admin (SQL create_own_space). Returns the space id. */
  createOwnSpace(input: { organizationId: string; slug: string; name: string; ownerName: string; actorId: string }): Promise<string>;
  /** Spaces the profile owns, ordered by name. */
  ownedSpaces(profileId: string): Promise<Space[]>;
  /**
   * Sign-in state per account (SQL platform_account_states, platform admins only). spaceId null = platform
   * links, else that space's. Unknown ids are left out.
   */
  accountStates(profileIds: string[], spaceId: string | null): Promise<AccountState[]>;
  /** Owners of every space. Empty unless the caller is a platform admin (RLS). */
  spaceOwners(): Promise<SpaceOwner[]>;

  // studio team (G15, staff.manage)
  /** Staff with name + email (SQL space_staff). Empty without staff.manage. */
  staff(spaceId: string): Promise<StaffEntry[]>;
  /** Adds the account with this email as staff + space profile (SQL add_staff). Null when no account has
   *  the email. ConstraintError(ALREADY_MEMBER) when already staff. */
  addStaff(row: NewStaff): Promise<string | null>;
  setMemberRole(spaceId: string, profileId: string, role: StaffRole): Promise<void>;
  /** Also drops the profile's community ticks in the space. */
  removeMember(spaceId: string, profileId: string): Promise<void>;

  // studio people (customers.manage)
  /** Profile id of the account with the email, given a space profile (name kept when it has one); null = no account. */
  addPerson(row: NewPerson): Promise<string | null>;
  spaceDomains(spaceId: string): Promise<SpaceDomain[]>;
  /** Primary domain of every space that has one (space_domains is public). */
  primaryDomains(): Promise<SpaceDomain[]>;
  /** Host stored lowercased; ConstraintError when taken or a second primary. */
  addSpaceDomain(row: SpaceDomain): Promise<void>;
  removeSpaceDomain(host: string): Promise<void>;
  /** Makes host its space's only primary domain. False when the host is unknown. */
  setPrimaryDomain(host: string): Promise<boolean>;

  // branding (one row per space; none = defaults)
  branding(spaceId: string): Promise<SpaceBranding | null>;
  /** Upsert on space_id. */
  saveBranding(row: SpaceBranding): Promise<SpaceBranding>;

  // products (ordered by position); content tree: contentRepo.ts
  products(spaceId: string): Promise<Product[]>;
  product(id: string): Promise<Product | null>;
  productBySlug(spaceId: string, slug: string): Promise<Product | null>;

  createProduct(input: NewProduct): Promise<Product>;
  updateProduct(id: string, patch: ProductPatch): Promise<Product>;
  /** Swap with sibling. OWES RPC: reorder_* (atomic). */
  move(table: Reorderable, id: string, direction: Direction): Promise<void>;

  // access
  activeGrant(productId: string, profileId: string, now: Date): Promise<Grant | null>;
  grants(spaceId: string, profileId: string, now: Date): Promise<Grant[]>;
  grantsForProduct(productId: string): Promise<Grant[]>;
  grantsForOrder(orderId: string): Promise<Grant[]>;
  /**
   * One active grant per (product, profile, access group) is a constraint. An access group must
   * belong to the product.
   */
  createGrant(input: NewGrant): Promise<Grant>;
  revokeGrant(id: string): Promise<void>;
  /** Grants paid for by a subscription (G5). */
  grantsForSubscription(subscriptionId: string): Promise<Grant[]>;
  /** null = no end. A cancelled subscription keeps access until its period ends. */
  setGrantExpiry(id: string, expiresAt: Date | null): Promise<void>;

  // quizzes (G26). Questions by part then position, options by position.
  quizQuestions(partIds: readonly string[]): Promise<QuizQuestion[]>;
  quizQuestion(id: string): Promise<QuizQuestion | null>;
  /** Correct option ids. Editors only: RLS returns none to members. */
  quizKey(partIds: readonly string[]): Promise<Set<string>>;
  /** Needs two options and one correct (QUIZ_QUESTION_OPTIONS). Returns the question id. */
  saveQuizQuestion(input: QuizQuestionInput): Promise<string>;
  deleteQuizQuestion(id: string): Promise<void>;
  /** Grades on the server and stores the attempt. Supabase: profileId is the signed-in user. */
  submitQuiz(programId: string, partId: string, profileId: string, optionIds: readonly string[]): Promise<QuizAttempt>;
  /** Newest first. */
  quizAttempts(profileId: string, programId: string, partIds: readonly string[]): Promise<QuizAttempt[]>;

  // certificates (G26)
  /**
   * Issues the member's certificate, or returns the one they have. Needs the program's
   * certificates on (CERTIFICATES_OFF), an active grant and every published step in a published
   * module done (CERTIFICATE_NOT_EARNED). Supabase: profileId is the signed-in user.
   */
  issueCertificate(programId: string, profileId: string): Promise<Certificate>;
  /** The member's certificate, null before it is issued. */
  certificate(programId: string, profileId: string): Promise<Certificate | null>;
  /**
   * Share link on (random token, kept while on) or off (token cleared, link dead). Needs an issued
   * certificate, certificates on (CERTIFICATES_OFF) and a space display name to share
   * (CERTIFICATE_NEEDS_NAME). Supabase: profileId is the signed-in user.
   */
  setCertificateSharing(programId: string, profileId: string, shared: boolean): Promise<Certificate>;
  /** Public read behind a share token in this space; null when unknown, revoked or certificates off. */
  sharedCertificate(spaceId: string, token: string): Promise<SharedCertificate | null>;

  // site (pages ordered by title; versions newest first)
  pages(spaceId: string): Promise<Page[]>;
  page(id: string): Promise<Page | null>;
  pageBySlug(spaceId: string, kind: PageKind, slug: string): Promise<Page | null>;
  /** Visitor reads (view published_pages): published pages only, no draft; no posts while the blog is off. Ordered by title. */
  publishedPages(spaceId: string): Promise<PublishedPage[]>;
  publishedPage(spaceId: string, kind: PageKind, slug: string): Promise<PublishedPage | null>;
  createPage(input: NewPage): Promise<Page>;
  /** Sets updatedAt. Unique (space, kind, slug) and one home per space are constraints. */
  updatePage(id: string, patch: PagePatch): Promise<Page>;
  /** Cascades to versions. */
  deletePage(id: string): Promise<void>;
  pageVersions(pageId: string): Promise<PageVersion[]>;
  addPageVersion(input: NewPageVersion): Promise<PageVersion>;
  /** None saved = empty nav, blog on. */
  siteNav(spaceId: string): Promise<SiteNav>;
  /** Upsert on space_id; what is left out stays as it is. */
  saveSiteNav(patch: Pick<SiteNav, 'spaceId'> & Partial<SiteNav>): Promise<SiteNav>;

  // commerce: offers (ordered by title)
  offers(spaceId: string): Promise<Offer[]>;
  offer(id: string): Promise<Offer | null>;
  offerBySlug(spaceId: string, slug: string): Promise<Offer | null>;
  createOffer(input: NewOffer): Promise<Offer>;
  updateOffer(id: string, patch: OfferPatch): Promise<Offer>;
  /** Refused (constraint) once the offer has orders: unpublish instead. */
  deleteOffer(id: string): Promise<void>;
  offerItems(offerId: string): Promise<OfferItem[]>;
  /**
   * Replaces the set (one row per product). Products must be in the offer's space; an access group
   * must belong to its product (community products only).
   */
  setOfferItems(offerId: string, items: readonly OfferItem[]): Promise<void>;

  // commerce: orders (newest first)
  orders(spaceId: string): Promise<Order[]>;
  order(id: string): Promise<Order | null>;
  orderByProviderId(provider: OrderProvider, providerOrderId: string): Promise<Order | null>;
  orderByCaptureId(provider: OrderProvider, captureId: string): Promise<Order | null>;
  createOrder(input: NewOrder): Promise<Order>;
  /** Unique (provider, capture_id) is a constraint. */
  updateOrder(id: string, patch: OrderPatch): Promise<Order>;

  // commerce: coupons (G23, ordered by code). Codes are matched uppercase.
  coupons(spaceId: string): Promise<Coupon[]>;
  coupon(id: string): Promise<Coupon | null>;
  couponByCode(spaceId: string, code: string): Promise<Coupon | null>;
  createCoupon(input: NewCoupon): Promise<Coupon>;
  updateCoupon(id: string, patch: CouponPatch): Promise<Coupon>;
  /** Refused (constraint) once orders used the coupon: deactivate instead. */
  deleteCoupon(id: string): Promise<void>;
  couponUses(couponId: string, email: string): Promise<CouponUses>;
  /** Public checkout: whether to show the coupon field. Leaks no codes. */
  hasActiveCoupon(offerId: string, now: Date): Promise<boolean>;

  // commerce: subscriptions and payment plans (G5, newest first). Server writes only.
  subscriptions(spaceId: string): Promise<Subscription[]>;
  subscriptionsForProfile(spaceId: string, profileId: string): Promise<Subscription[]>;
  subscription(id: string): Promise<Subscription | null>;
  subscriptionByProviderId(provider: RecurringProvider, providerSubscriptionId: string): Promise<Subscription | null>;
  /** Unique (provider, provider subscription id) is a constraint. */
  createSubscription(input: NewSubscription): Promise<Subscription>;
  updateSubscription(id: string, patch: SubscriptionPatch): Promise<Subscription>;
  /**
   * Idempotent on (provider, sale id); false = already recorded. Adds one payment, extends the
   * period by one interval from the payment, clears past_due, completes a paid-off plan. Atomic in SQL.
   */
  recordSubscriptionPayment(input: NewSubscriptionPayment): Promise<boolean>;
  /** Oldest first. */
  subscriptionPayments(subscriptionId: string): Promise<SubscriptionPayment[]>;
  /** Marks a sale of the space refunded; null when unknown there. */
  refundSubscriptionPayment(spaceId: string, provider: RecurringProvider, saleId: string): Promise<SubscriptionPayment | null>;
  /** Cached provider billing plan id for these terms, or null. */
  providerPlan(
    offerId: string,
    provider: RecurringProvider,
    livemode: boolean,
    termsKey: string,
  ): Promise<string | null>;
  saveProviderPlan(row: ProviderPlan): Promise<void>;

  // commerce: PayPal credentials (G28). Secret apart: Vault in SQL, never sent to the browser.
  paymentCredentials(spaceId: string, env: PaymentEnv): Promise<PaymentCredentials | null>;
  paymentSecret(spaceId: string, env: PaymentEnv): Promise<string | null>;
  /** Upsert on (space, env). secret null = keep the stored one. */
  savePaymentCredentials(row: PaymentCredentials, secret: string | null): Promise<void>;

  // commerce: contacts (G16, ordered by email) + claim links (G4)
  contacts(spaceId: string): Promise<Contact[]>;
  upsertContact(input: ContactUpsert): Promise<Contact>;
  // closing an organization (G50)
  /** Null = open. Everyone may read it. */
  organizationClosing(organizationId: string): Promise<OrganizationClosing | null>;
  closings(): Promise<OrganizationClosing[]>;
  /** As the platform owner. All access ends CLOSING_DAYS from now. */
  closeOrganization(organizationId: string): Promise<void>;
  /** Up to `limit` people not told yet, now marked as told. Service only. */
  claimClosingNotices(organizationId: string, limit: number): Promise<{ profileId: string; email: string }[]>;
  /** The mail did not go out: tell them next time. */
  releaseClosingNotice(organizationId: string, profileId: string): Promise<void>;
  untoldPeople(organizationId: string): Promise<number>;
  /** Subscriptions and payment plans that still charge someone, in every space of the organization. */
  runningSubscriptions(organizationId: string): Promise<Subscription[]>;
  /** Everyone who belongs to it, by name, for its copy. Service only. */
  organizationPeople(organizationId: string): Promise<OrganizationPerson[]>;
  /** As the platform owner, after the end date. Every row of the organization goes; logins stay. */
  deleteOrganization(organizationId: string): Promise<void>;

  // mailbox of an organization (G49)
  /** RLS: its admins. */
  organizationMail(organizationId: string): Promise<OrganizationMail | null>;
  /** As the signed-in admin (writes the history). password null = keep the stored one. */
  saveOrganizationMail(row: Omit<OrganizationMail, 'updatedAt'>, password: string | null): Promise<void>;
  organizationMailPassword(organizationId: string): Promise<string | null>;
  /** When this person was last emailed a one-time link for one place (null = platform). */
  lastEmailedLinkAt(spaceId: string | null, profileId: string): Promise<Date | null>;

  createClaimToken(row: ClaimToken): Promise<void>;
  /** Deletes the unused claim links of a person in one scope (spaceId null = platform links). */
  revokeClaimTokens(profileId: string, spaceId: string | null): Promise<void>;
  /** Marks a valid (unused, unexpired, same space; null = platform link) token used and returns it; else null. Atomic in SQL. */
  consumeClaimToken(spaceId: string | null, tokenHash: string, now: Date): Promise<ClaimToken | null>;

  // clubs (G32): products of kind 'club'. createProduct also makes the club's hub group and channel.
  /** Oldest first, without paid memberships that ended (G44). RLS: own row, or staff with products.edit. */
  clubMembers(clubId: string): Promise<ClubMember[]>;
  /** Clubs of every space this profile joined, oldest first. Same rule. */
  clubsJoined(profileId: string): Promise<ClubMember[]>;
  /** Published clubs only; a sold club needs an active grant (constraints). Joining twice keeps the first row. */
  joinClub(clubId: string, profileId: string): Promise<void>;
  leaveClub(clubId: string, profileId: string): Promise<void>;
  /** Service repo only. Deletes paid memberships that ended; returns how many. */
  dropEndedClubMembers(): Promise<number>;
  /** With members, hub group, channels, meetings and emails. Other product kinds stay. Refused while in an offer or someone holds a grant. */
  deleteClub(id: string): Promise<void>;
  /** Which emails a member wants. No row (not joined) = nothing happens. */
  setClubEmails(clubId: string, profileId: string, patch: Partial<ClubEmailChoices>): Promise<void>;
  /** Newest first. Staff with products.edit. */
  clubEmails(clubId: string): Promise<ClubEmail[]>;
  /** Written before sending, so a send that breaks off still shows. */
  addClubEmail(input: Pick<ClubEmail, 'clubId' | 'subject' | 'body'> & { sentBy: string }): Promise<ClubEmail>;
  /** Service repo only. */
  finishClubEmail(id: string, counts: { sent: number; failed: number }): Promise<void>;
  /** Service repo only. Marks one meeting date as reminded; returns the members not marked before. */
  claimClubReminders(meeting: ClubReminder, profileIds: readonly string[]): Promise<string[]>;

  // community (G12): access groups, default first then by title
  accessGroups(communityId: string): Promise<AccessGroup[]>;
  accessGroup(id: string): Promise<AccessGroup | null>;
  /** Community must be a product of kind 'community'; at most one default group per community. */
  createAccessGroup(input: NewAccessGroup): Promise<AccessGroup>;
  updateAccessGroup(id: string, patch: AccessGroupPatch): Promise<AccessGroup>;
  /** Refused for the default group and for a group used by channels, grants or offers. */
  deleteAccessGroup(id: string): Promise<void>;

  // community: channels ordered by position
  channels(communityId: string): Promise<Channel[]>;
  channel(id: string): Promise<Channel | null>;
  /** Community must be a product of kind 'community'; the access group must be one of its groups. */
  createChannel(input: NewChannel): Promise<Channel>;
  updateChannel(id: string, patch: ChannelPatch): Promise<Channel>;
  /** Cascades to posts (with comments and reactions), messages and channel members. */
  deleteChannel(id: string): Promise<void>;
  /** Profile ids invited to a private channel. */
  channelMembers(channelId: string): Promise<string[]>;
  setChannelMember(channelId: string, profileId: string, on: boolean): Promise<void>;

  // moderation (G15): channel moderators (community members picked by staff) and reports
  channelModerators(channelId: string): Promise<string[]>;
  /** Everyone who moderates the channel (staff with community.moderate who reach it, picked moderators who read it). Readers of the channel only (RLS). */
  channelModeratorIds(channelId: string): Promise<string[]>;
  setChannelModerator(channelId: string, profileId: string, on: boolean): Promise<void>;
  /** Newest first. */
  reports(communityId: string): Promise<Report[]>;
  report(id: string): Promise<Report | null>;
  /** Once per reporter and target; reason null or 1..REPORT_REASON_MAX; target must exist (post, post comment, channel line). */
  createReport(input: NewReport): Promise<void>;
  /** Resolves the reports among ids that are still open. */
  resolveReports(ids: readonly string[], resolution: ReportResolution): Promise<void>;
  /** Report id -> reporter id. Empty unless the caller moderates the whole community (SQL: report_reporters). */
  reportReporters(communityId: string): Promise<Record<string, string>>;
  /** Profile ids whose new posts wait for approval in this community. */
  postApprovalMembers(communityId: string): Promise<string[]>;
  /** Profile must be a member of the community (SQL policy). */
  setPostApproval(communityId: string, profileId: string, on: boolean): Promise<void>;
  /** Newest first. */
  moderationLog(communityId: string): Promise<ModerationLogEntry[]>;
  /** Target must exist (post, or comment on a post); channel and community come from it. */
  logModeration(entry: NewModerationLog): Promise<void>;

  /** Recorded changes of one space, newest first. The hub also has those of deleted spaces. RLS: its admins. */
  changeLog(space: Pick<Space, 'id' | 'organizationId'>, limit: number): Promise<ChangeLogEntry[]>;

  /** The latest `limit` messages, returned oldest first. */
  messages(where: MessageWhere, limit: number): Promise<Message[]>;
  message(id: string): Promise<Message | null>;
  /** Body 1..4000 chars. Exactly one of channelId (a chat channel) or threadId (constraint). */
  createMessage(input: NewMessage): Promise<Message>;
  deleteMessage(id: string): Promise<void>;

  /** Threads the profile takes part in, in every community (G30 global inbox). */
  dmThreads(profileId: string): Promise<DmThread[]>;
  dmThread(id: string): Promise<DmThread | null>;
  dmThreadBetween(communityId: string, x: string, y: string): Promise<DmThread | null>;
  /** Stores the pair ordered (aId < bId); unique per community (constraint). x !== y. */
  createDmThread(communityId: string, x: string, y: string): Promise<DmThread>;
  dmReads(profileId: string, threadIds: readonly string[]): Promise<DmRead[]>;
  /** Upsert on (thread, profile). */
  markDmRead(threadId: string, profileId: string, now: Date): Promise<void>;
  /** Blocks in either direction that involve the profile. */
  blocks(communityId: string, profileId: string): Promise<Block[]>;
  setBlock(row: Block, on: boolean): Promise<void>;
  /** Defaults when no row is stored. */
  communitySettings(communityId: string): Promise<CommunitySettings>;
  /** Upsert on community_id. */
  saveCommunitySettings(row: CommunitySettings): Promise<void>;
  /** Profile ids of assistant/support staff ticked for the community (space_member_communities). */
  communityStaff(communityId: string): Promise<string[]>;
  /** Profile must be staff of the community's space. */
  setCommunityStaff(communityId: string, profileId: string, on: boolean): Promise<void>;
  /** Active grant holders + staff who reach the community (owner/admin or ticked). Readers of the community only (RLS). */
  communityRoster(communityId: string): Promise<RosterEntry[]>;

  /** Pinned first, then newest first. */
  posts(channelId: string): Promise<Post[]>;
  post(id: string): Promise<Post | null>;
  /** Body 1..10000 chars (constraint). */
  createPost(input: NewPost): Promise<Post>;
  updatePost(id: string, patch: PostPatch): Promise<Post>;
  /** Cascades to its comments, reactions, notifications and photo rows (not the stored files). */
  deletePost(id: string): Promise<void>;

  /** Photos of the given posts, by position. */
  postPhotos(postIds: readonly string[]): Promise<PostPhoto[]>;
  /** Appends after the last photo. Paths and thumbnails in the post's channel folder, max 10 per post (constraint). */
  addPostPhotos(postId: string, photos: readonly NewPostPhoto[]): Promise<PostPhoto[]>;
  deletePostPhoto(id: string): Promise<void>;

  /** Oldest first, for every target id given. */
  comments(targetType: CommentTarget, targetIds: readonly string[]): Promise<Comment[]>;
  comment(id: string): Promise<Comment | null>;
  /** Body 1..5000 chars. Parent must be a top-level comment on the same target (constraint). */
  createComment(input: NewComment): Promise<Comment>;
  updateComment(id: string, patch: CommentPatch): Promise<Comment>;
  /** Cascades to replies and reactions. */
  deleteComment(id: string): Promise<void>;

  reactions(targetType: ReactionTarget, targetIds: readonly string[]): Promise<Reaction[]>;
  /** on = insert if missing; off = delete. Unique (target, profile, emoji). */
  setReaction(row: Reaction, on: boolean): Promise<void>;

  /** Newest first, at most `limit`. */
  notifications(spaceId: string, recipientId: string, limit: number): Promise<Notification[]>;
  unreadNotificationCount(spaceId: string, recipientId: string): Promise<number>;
  addNotifications(rows: readonly NewNotification[]): Promise<void>;
  markNotificationsRead(spaceId: string, recipientId: string, now: Date): Promise<void>;

  // web push (Launch 6 item 6)
  /**
   * As the caller (SQL: save_push_subscription). Needs a profile on the space; replaces any row
   * with the same endpoint, whoever owned it. https endpoint; keys 1..200 chars.
   */
  savePushSubscription(row: PushSubscription): Promise<void>;
  deletePushSubscription(profileId: string, endpoint: string): Promise<void>;
  /** As the caller. Whether this endpoint is still saved for them on this space (dead ones get deleted). */
  hasPushSubscription(spaceId: string, profileId: string, endpoint: string): Promise<boolean>;
  /** Service role only. Rows of these profiles on this space. */
  pushSubscriptions(spaceId: string, profileIds: readonly string[]): Promise<PushSubscription[]>;
  /** Service role only. Drops dead endpoints (push service said 404/410). */
  deletePushSubscriptions(endpoints: readonly string[]): Promise<void>;
  /** Service role only. Push types these profiles turned off on this space. */
  pushMutes(spaceId: string, profileIds: readonly string[]): Promise<PushMute[]>;
  /** As the caller. Needs a profile on the space. Idempotent both ways. */
  setPushMute(spaceId: string, profileId: string, type: NotificationType, muted: boolean): Promise<void>;

  // gamification (G12): points ledger is written by triggers on the source rows (SQL) or the
  // withPoints wrapper (fake); repo callers only read it.
  /** Totals per profile with points earned since `since` (null = all time), highest first. */
  pointTotals(communityId: string, since: Date | null): Promise<PointTotal[]>;

  /** Newest start first. */
  challenges(communityId: string): Promise<Challenge[]>;
  challenge(id: string): Promise<Challenge | null>;
  /** Title non-blank, endsAt > startsAt, group of the same community (constraints). */
  createChallenge(input: NewChallenge): Promise<Challenge>;
  updateChallenge(id: string, patch: ChallengePatch): Promise<Challenge>;
  /** Cascades to entries (and their points). */
  deleteChallenge(id: string): Promise<void>;
  /** Oldest first. */
  challengeEntries(challengeId: string): Promise<ChallengeEntry[]>;
  /** One per profile; body 1..5000; createdAt inside the challenge window (constraints). */
  createChallengeEntry(row: ChallengeEntry): Promise<void>;
  deleteChallengeEntry(challengeId: string, profileId: string): Promise<void>;

  /** Soonest start first. */
  meetups(communityId: string): Promise<Meetup[]>;
  meetup(id: string): Promise<Meetup | null>;
  /** Title non-blank, https location, endsAt > startsAt, group and channel of the same community. */
  createMeetup(input: NewMeetup): Promise<Meetup>;
  updateMeetup(id: string, patch: MeetupPatch): Promise<Meetup>;
  /**
   * Cascades to RSVPs and occurrence edits. A schedule change drops edits and RSVPs of
   * occurrences the series no longer has (trigger meetups_trim).
   */
  deleteMeetup(id: string): Promise<void>;
  /** "This event only" edits and cancels of a series. */
  meetupOccurrences(meetupId: string): Promise<MeetupOccurrence[]>;
  /** Upsert one. The occurrence must exist; cancelling drops its RSVPs. */
  setMeetupOccurrence(row: MeetupOccurrence): Promise<void>;
  /**
   * "This and following": a new series from occurrence `at` (>= 1) with the same rules takes over
   * the edits and RSVPs from there on (renumbered from 0); the old series ends before `at`.
   */
  splitMeetup(meetupId: string, at: number): Promise<Meetup>;
  /** Every occurrence's RSVPs. */
  meetupRsvps(meetupId: string): Promise<MeetupRsvp[]>;
  setRsvp(meetupId: string, occurrence: number, profileId: string, on: boolean, now: Date): Promise<void>;

  // coaching (G18, G19)
  coachingProgram(productId: string): Promise<CoachingProgram | null>;
  /** Upsert. Product kind coaching; 15..360 minutes; >= 1 session; https location (constraints). */
  saveCoachingProgram(row: CoachingProgram): Promise<void>;
  coachSettings(spaceId: string): Promise<CoachSettings | null>;
  /** Upsert. Valid zone; buffers and notice >= 0; window 1..200 days; cutoff >= 0. */
  saveCoachSettings(row: CoachSettings): Promise<void>;
  availabilityRules(spaceId: string): Promise<AvailabilityRule[]>;
  /** Weekday 0..6; 0 <= start < end <= 1440. */
  createAvailabilityRule(input: NewAvailabilityRule): Promise<AvailabilityRule>;
  deleteAvailabilityRule(id: string): Promise<void>;
  availabilityOverrides(spaceId: string): Promise<AvailabilityOverride[]>;
  /** Date YYYY-MM-DD; both minutes null (day off) or 0 <= start < end <= 1440. */
  createAvailabilityOverride(input: NewAvailabilityOverride): Promise<AvailabilityOverride>;
  deleteAvailabilityOverride(id: string): Promise<void>;
  /** Soonest start first. */
  coachingSessions(where: SessionWhere): Promise<CoachingSession[]>;
  coachingSession(id: string): Promise<CoachingSession | null>;
  /**
   * Coach-made session. end > start, https location, product of the space, and no overlap with
   * another scheduled session of the space (exclusion constraint).
   */
  createCoachingSession(input: NewCoachingSession): Promise<CoachingSession>;
  /**
   * Client booking (SQL: book_coaching_session RPC, atomic). Same checks as createCoachingSession
   * plus: one_on_one product, client holds an active grant at createdAt, and has fewer non-cancelled
   * sessions of the product than sessionsIncluded.
   */
  bookCoachingSession(input: NewCoachingSession & { clientId: string }): Promise<CoachingSession>;
  /**
   * Client move (startsAt) or cancel (null) of their own session (SQL: change_coaching_session RPC;
   * clients have no UPDATE right). Scheduled only, before the coach's cancel cutoff; a move keeps
   * the length and must be in the future. Live DB uses auth.uid() and now(), not clientId/now.
   */
  changeOwnCoachingSession(input: { sessionId: string; clientId: string; startsAt: Date | null; now: Date }): Promise<CoachingSession>;
  /** Same checks as create when it stays scheduled. Staff only (RLS). */
  updateCoachingSession(id: string, patch: CoachingSessionPatch): Promise<CoachingSession>;
  sessionNote(sessionId: string): Promise<SessionNote | null>;
  /** Upsert; body up to 20000 chars. */
  saveSessionNote(row: SessionNote): Promise<void>;
  calendarConnection(spaceId: string): Promise<CalendarConnection | null>;
  /** Service role only (Vault). */
  calendarRefreshToken(spaceId: string): Promise<string | null>;
  /** Upsert row + token. */
  saveCalendarConnection(row: CalendarConnection, refreshToken: string): Promise<void>;
  deleteCalendarConnection(spaceId: string): Promise<void>;

  // dev only (fake auth switcher)
  profilesInSpace(spaceId: string): Promise<Profile[]>;
}
