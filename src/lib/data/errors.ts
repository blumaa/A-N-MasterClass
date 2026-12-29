// Data rule broken by user input (unique, check, FK). Supabase adapter maps Postgres
// 23505 / 23514 / 23503 to this. Anything else is a bug and must propagate.
export class ConstraintError extends Error {
  override name = 'ConstraintError';
}

/** Two scheduled coaching sessions of a space overlap (exclusion constraint). Features match on it. */
export const SESSION_OVERLAP = 'overlaps another session';

// Tenancy constraint texts, shared by the fake repo and constraintMessages (platform admin).
export const SLUG_RESERVED = 'slug reserved';
export const HOST_TAKEN = 'host taken';
export const ONE_PRIMARY_DOMAIN = 'space already has a primary domain';
export const ONE_COMMUNITY = 'space already has a community';
export const ALREADY_MEMBER = 'already a member';
export const SELF_ROLE = 'you cannot change your own role';
// Organizations (G45). Raised by trigger spaces_organization.
export const SPACE_NEEDS_ORGANIZATION = 'a space needs an organization';
/** Raised by trigger spaces_admin_limits. */
export const SPACE_NOT_DRAFT_AGAIN = 'an opened space is hidden, not a draft';
export const SPACE_NEEDS_ADDRESS = 'the space has no web address yet';
export const SPACE_NEEDS_MAILBOX = 'the organization has no mailbox yet';
export const MAILBOX_NEEDS_PASSWORD = 'a mailbox needs its password';
// Closing (G50): *_closing.sql.
export const ORGANIZATION_CLOSED = 'the organization is closed';
export const MEMBERS_HAVE_ACCESS = 'members still have access';
export const SUBSCRIPTIONS_RUNNING = 'subscriptions still running';
export const NOT_AN_ORGANIZATION = 'not an organization';
export const ORGANIZATION_STAYS = 'an organization stays an organization';

// Report texts, shared by the fake repo and constraintMessages (moderation).
export const ALREADY_REPORTED = 'already reported';
export const REPORT_TARGET_MISSING = 'content not found';

// Community file texts (post photos, chat attachments), shared by the fake repo and constraintMessages.
export const FILE_OUTSIDE_FOLDER = 'file is outside its folder';
export const FILE_IN_USE = 'file already used';
export const TOO_MANY_PHOTOS = 'too many photos on this post';
export const ATTACHMENT_INCOMPLETE = 'attachment needs a name, type and size';

// Push subscription text, shared by the fake repo and constraintMessages.
export const INVALID_PUSH_SUBSCRIPTION = 'invalid push subscription';

// Recurring meetup texts, shared by the fake repo and constraintMessages.
export const INVALID_REPEAT = 'invalid repeat';
export const OCCURRENCE_MISSING = 'no such occurrence';

// Quiz texts (G26), shared by the fake repo and constraintMessages.
export const QUIZ_QUESTION_OPTIONS = 'a question needs two answers and one correct answer';
export const QUIZ_PROMPT = 'question required';
export const QUIZ_OPTION_LABEL = 'answer required';
export const QUIZ_EMPTY = 'quiz has no questions';
export const QUIZ_PASS_PERCENT = 'pass mark must be 1 to 100';
export const INVALID_VIMEO_REF = 'vimeo video ref is not valid';
export const ALT_TEXT_TOO_LONG = 'Image description is too long (max 500 characters).';

// Certificate texts (G26), shared by the fake repo and constraintMessages.
export const CERTIFICATES_OFF = 'certificates are off for this program';
export const CERTIFICATE_NOT_EARNED = 'finish every step to earn the certificate';
export const CERTIFICATES_PROGRAM_ONLY = 'only programs give certificates';
export const CERTIFICATE_NEEDS_NAME = 'add a display name to your profile before sharing';

// Coupons, bumps, upsells (G23).
export const COUPON_CODE = 'code: 3 to 32 letters, digits, - or _';
export const COUPON_CODE_TAKEN = 'code taken';
export const COUPON_DISCOUNT = 'set a percent (1-100) or an amount with a currency';
export const COUPON_MAX_USES = 'max uses must be at least 1';
export const COUPON_HAS_ORDERS = 'coupon has orders';
export const COUPON_OFFER_SPACE = 'offer not in coupon space';
export const OFFER_LINK_SPACE = 'linked offer not in this space';
/** G29: communities come free with any purchase in the space, so offers never carry one. Raised by trigger offer_products_not_community. */
export const COMMUNITY_NOT_SOLD = 'communities are not sold in offers';
// Clubs (G32, G44). Raised by triggers club_members_published, products_club_group, products_club_delete_unused;
// CLUB_PAID by policy club_members_join.
export const CLUB_PAID = 'only buyers join a paid club';
export const CLUB_IN_USE = 'club in use';
export const CLUB_NOT_OPEN = 'not a published club';
export const CLUB_NEEDS_HUB = 'a club needs the hub community';
export const OFFER_LINK_SELF = 'an offer cannot link to itself';
export const ORDER_EXTRAS = 'discount needs a coupon, bump price needs a bump offer';

// Subscriptions and payment plans (G5).
export const OFFER_TERMS =
  'check the price type: paid, with an interval; a payment plan needs a valid number of payments and no trial';
export const OFFER_TRIAL_DAYS = 'trial: 1 to 365 days';
export const OFFER_HAS_SUBSCRIPTIONS = 'offer has subscriptions';
export const SUBSCRIPTION_ID_TAKEN = 'provider subscription id taken';

// Content library (G35-G37), shared by the fake repo and constraintMessages.
export const CONTENT_IN_USE = 'still in use: take it out first';
export const CONTENT_SPACE = 'content must belong to the same space';
export const CONTENT_ALREADY_THERE = 'already in there';
export const RESOURCE_TITLE = 'title: 1 to 200 characters';
export const RESOURCE_URL = 'use a web address that starts with https:// or http://';
export const RESOURCE_TAGS = 'use at most 20 tags';
