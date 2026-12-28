// In-memory tables for DATA_SOURCE=fake. REPLACED BY: Supabase tables (supabase/migrations).
import type {
  Lesson,
  Resource,
  Coupon,
  ProviderPlan,
  Subscription,
  SubscriptionPayment,
  AccessGroup,
  AvailabilityOverride,
  AvailabilityRule,
  CalendarConnection,
  Certificate,
  CoachingProgram,
  CoachingSession,
  CoachSettings,
  SessionNote,
  Block,
  Challenge,
  ChallengeEntry,
  Meetup,
  MeetupOccurrence,
  MeetupRsvp,
  PointsEntry,
  Channel,
  ChannelMember,
  ClubEmail,
  ClubMember,
  ClubReminder,
  ModerationLogEntry,
  ChangeLogEntry,
  CommunitySettings,
  DmRead,
  DmThread,
  Message,
  ClaimToken,
  OrganizationClosing,
  OrganizationMail,
  Comment,
  CommunityStaff,
  Contact,
  Grant,
  Member,
  Notification,
  Offer,
  OfferProduct,
  Order,
  Page,
  PageVersion,
  PaymentCredentials,
  PaymentEnv,
  Post,
  PostPhoto,
  Product,
  PersonProfile,
  Profile,
  PushMute,
  PushSubscription,
  QuizAttempt,
  Reaction,
  SiteNav,
  Space,
  SpaceDomain,
  SpaceBranding,
  Step,
  StepProgress,
} from '../types';
import type { FakeLessonStep, FakePart, FakeProgramLesson } from './fakeContentRepo';
import type { FakeReport } from './fakeModerationRepo';
import type { FakeQuizOption, FakeQuizQuestion } from './fakeQuizRepo';

export type Db = {
  spaces: Space[];
  spaceDomains: SpaceDomain[];
  profiles: Profile[];
  personProfiles: PersonProfile[];
  /** Who belongs to a space; names are in personProfiles. */
  spaceProfiles: { spaceId: string; profileId: string }[];
  branding: SpaceBranding[];
  members: Member[];
  products: Product[];
  resources: Resource[];
  steps: Step[];
  lessons: Lesson[];
  programLessons: FakeProgramLesson[];
  lessonSteps: FakeLessonStep[];
  parts: FakePart[];
  quizQuestions: FakeQuizQuestion[];
  /** Options carry the answer key here; Supabase keeps it in quiz_keys. */
  quizOptions: FakeQuizOption[];
  quizAttempts: QuizAttempt[];
  certificates: Certificate[];
  grants: Grant[];
  stepProgress: StepProgress[];
  pages: Page[];
  pageVersions: PageVersion[];
  siteNav: SiteNav[];
  offers: Offer[];
  offerProducts: OfferProduct[];
  orders: Order[];
  /** Fake keeps the offer links inline (coupon_offers in SQL). */
  coupons: Coupon[];
  subscriptions: Subscription[];
  subscriptionPayments: SubscriptionPayment[];
  providerPlans: ProviderPlan[];
  paymentCredentials: PaymentCredentials[];
  /** Stands in for Supabase Vault. */
  paymentSecrets: { spaceId: string; env: PaymentEnv; secret: string }[];
  organizationClosings: OrganizationClosing[];
  /** SQL: person_profiles.closing_told_at. */
  closingTold: { organizationId: string; profileId: string }[];
  organizationMail: OrganizationMail[];
  /** Stands in for Supabase Vault. */
  mailSecrets: { organizationId: string; password: string }[];
  contacts: Contact[];
  claimTokens: ClaimToken[];
  clubMembers: ClubMember[];
  clubEmails: ClubEmail[];
  clubRemindersSent: (ClubReminder & { profileId: string; sentAt: Date })[];
  accessGroups: AccessGroup[];
  channels: Channel[];
  channelMembers: ChannelMember[];
  channelModerators: ChannelMember[];
  reports: FakeReport[];
  postApprovalMembers: { communityId: string; profileId: string }[];
  moderationLog: ModerationLogEntry[];
  /** Triggers write it in SQL; the fake has only seeded rows. */
  changeLog: ChangeLogEntry[];
  messages: Message[];
  dmThreads: DmThread[];
  dmReads: DmRead[];
  blocks: Block[];
  communitySettings: CommunitySettings[];
  communityStaff: CommunityStaff[];
  posts: Post[];
  postPhotos: PostPhoto[];
  comments: Comment[];
  reactions: Reaction[];
  notifications: Notification[];
  pushSubscriptions: PushSubscription[];
  pushMutes: (PushMute & { spaceId: string })[];
  pointsLedger: PointsEntry[];
  challenges: Challenge[];
  challengeEntries: ChallengeEntry[];
  meetups: Meetup[];
  meetupOccurrences: MeetupOccurrence[];
  meetupRsvps: MeetupRsvp[];
  coachingPrograms: CoachingProgram[];
  coachSettings: CoachSettings[];
  availabilityRules: AvailabilityRule[];
  availabilityOverrides: AvailabilityOverride[];
  coachingSessions: CoachingSession[];
  sessionNotes: SessionNote[];
  calendarConnections: CalendarConnection[];
  /** Stands in for Supabase Vault. */
  calendarSecrets: { spaceId: string; refreshToken: string }[];
};

export const emptyDb = (): Db => ({
  spaces: [],
  spaceDomains: [],
  profiles: [],
  personProfiles: [],
  spaceProfiles: [],
  branding: [],
  members: [],
  products: [],
  resources: [],
  steps: [],
  lessons: [],
  programLessons: [],
  lessonSteps: [],
  parts: [],
  quizQuestions: [],
  quizOptions: [],
  quizAttempts: [],
  certificates: [],
  grants: [],
  stepProgress: [],
  pages: [],
  pageVersions: [],
  siteNav: [],
  offers: [],
  offerProducts: [],
  orders: [],
  coupons: [],
  subscriptions: [],
  subscriptionPayments: [],
  providerPlans: [],
  paymentCredentials: [],
  paymentSecrets: [],
  organizationClosings: [],
  closingTold: [],
  organizationMail: [],
  mailSecrets: [],
  contacts: [],
  claimTokens: [],
  clubMembers: [],
  clubEmails: [],
  clubRemindersSent: [],
  accessGroups: [],
  channels: [],
  channelMembers: [],
  channelModerators: [],
  reports: [],
  postApprovalMembers: [],
  moderationLog: [],
  changeLog: [],
  messages: [],
  dmThreads: [],
  dmReads: [],
  blocks: [],
  communitySettings: [],
  communityStaff: [],
  posts: [],
  postPhotos: [],
  comments: [],
  reactions: [],
  notifications: [],
  pushSubscriptions: [],
  pushMutes: [],
  pointsLedger: [],
  challenges: [],
  challengeEntries: [],
  meetups: [],
  meetupOccurrences: [],
  meetupRsvps: [],
  coachingPrograms: [],
  coachSettings: [],
  availabilityRules: [],
  availabilityOverrides: [],
  coachingSessions: [],
  sessionNotes: [],
  calendarConnections: [],
  calendarSecrets: [],
});
