// The journey map: which screens, in which stage, what leads where. Every `story` must exist
// (e2e/storybook). How a screen looks comes from the app itself, never from here.
import type { MapBand, MapData, MapLink, MapPlan, MapScreen, MapStage, Who } from './mapTypes';

const V: Who[] = ['visitor'];
const M: Who[] = ['member'];
const VM: Who[] = ['visitor', 'member'];
const A: Who[] = ['admin'];
const O: Who[] = ['platform owner'];

/** `key` = the stage's part of the story ids: journeys-<key>--<story>. */
function stage(key: string, title: string, screens: MapScreen[]): MapStage {
  const full = <T extends { story: string }>(s: T): T => ({ ...s, story: `journeys-${key}--${s.story}` });
  return { id: key, title, screens: screens.map((s) => ({ ...full(s), states: s.states?.map(full) })) };
}

const MEMBER_STAGES: MapStage[] = [
  stage('1-find', 'Find', [
    { id: 'discover', story: 'discover', title: 'Discover', who: V, states: [{ id: 'discover-in', story: 'discover-signed-in', title: 'Signed in', who: M }] },
    { id: 'space', story: 'space-page', title: 'Space page', who: V, states: [{ id: 'space-in', story: 'space-page-signed-in', title: 'Signed in', who: M }] },
  ]),
  stage('2-join', 'Join', [
    { id: 'join', story: 'join-free', title: 'Join free', who: V },
    { id: 'password', story: 'choose-password', title: 'Choose a password', who: M },
    { id: 'welcome', story: 'welcome', title: 'Choose your name', who: M },
    { id: 'login', story: 'sign-in', title: 'Sign in', who: V },
    { id: 'forgot', story: 'forgot-password', title: 'Forgot password', who: V },
  ]),
  stage('3-home', 'Home', [
    { id: 'home', story: 'home', title: 'Home', who: M, states: [{ id: 'home-new', story: 'home-nothing-yet', title: 'Nothing yet', who: M }] },
    { id: 'calendar', story: 'calendar', title: 'Calendar', who: M },
  ]),
  stage('4-take-part', 'Take part', [
    { id: 'program', story: 'program-owned', title: 'Program', who: M, states: [{ id: 'program-visitor', story: 'program', title: 'Before buying', who: V }] },
    { id: 'checkout', story: 'checkout', title: 'Checkout', who: VM },
    { id: 'step', story: 'step', title: 'Step in a program', who: M },
    { id: 'club', story: 'club', title: 'Club', who: M, states: [{ id: 'club-visitor', story: 'club-before-joining', title: 'Before joining', who: V }] },
    { id: 'meeting', story: 'club-meeting', title: 'Club meeting', who: M },
    { id: 'coaching', story: 'coaching', title: 'Coaching', who: M },
  ]),
  stage('5-community', 'Community', [
    { id: 'community', story: 'community', title: 'Community', who: M, states: [{ id: 'community-visitor', story: 'community-visitor', title: 'Visitor', who: V }] },
    { id: 'post', story: 'post', title: 'Post and replies', who: M, states: [{ id: 'post-visitor', story: 'post-visitor', title: 'Visitor', who: V }] },
    { id: 'private-group', story: 'private-group', title: 'Private group', who: M },
  ]),
  stage('6-messages-and-settings', 'Messages and settings', [
    { id: 'messages', story: 'messages', title: 'Messages', who: M, states: [{ id: 'conversation', story: 'conversation', title: 'Conversation', who: M }] },
    { id: 'notifications', story: 'notifications', title: 'Notifications', who: M },
    { id: 'notify', story: 'notification-settings', title: 'Notification settings', who: M },
    { id: 'profile', story: 'profile', title: 'Profile', who: M },
    { id: 'account', story: 'account', title: 'Account', who: M },
    { id: 'billing', story: 'billing', title: 'Billing', who: M },
  ]),
  stage('9-closing', 'When an organization closes', [
    { id: 'closed', story: 'closed', title: 'Closed', who: V, states: [{ id: 'closed-in', story: 'closed-signed-in', title: 'Member, for 90 days', who: M }] },
  ]),
];

const ADMIN_STAGES: MapStage[] = [
  stage('7-platform-admin', 'Platform admin', [
    { id: 'organizations', story: 'organizations', title: 'Organizations', who: O },
    { id: 'new-organization', story: 'new-organization', title: 'New organization', who: O },
    { id: 'one-organization', story: 'one-organization', title: 'One organization', who: O, states: [{ id: 'closed-organization', story: 'closed-organization', title: 'After closing', who: O }] },
    { id: 'spaces', story: 'all-spaces', title: 'All spaces', who: O },
    { id: 'one-space', story: 'one-space', title: 'One space', who: O },
    { id: 'new-space', story: 'new-space', title: 'New space', who: O },
    { id: 'all-people', story: 'people', title: 'People', who: O },
  ]),
  stage('8-studio', 'Studio', [
    { id: 'programs', story: 'programs', title: 'Programs', who: A },
    { id: 'one-program', story: 'one-program', title: 'One program', who: A, states: [{ id: 'program-settings', story: 'program-settings', title: 'Program settings', who: A }] },
    { id: 'program-step', story: 'one-program-step', title: 'Edit a step beside the outline', who: A },
    { id: 'program-colours', story: 'program-colours', title: 'Program colours', who: A },
    { id: 'library', story: 'content-library', title: 'Content library', who: A },
    { id: 'one-file', story: 'one-file', title: 'Listen to and edit a file beside the list', who: A },
    { id: 'edit-step', story: 'edit-step', title: 'Edit a step', who: A },
    { id: 'studio-coaching', story: 'coaching', title: 'Coaching', who: A, states: [{ id: 'coaching-products', story: 'coaching-products', title: 'Coaching products', who: A }] },
    { id: 'one-coaching', story: 'one-coaching-product', title: 'One coaching product beside the list', who: A },
    { id: 'clubs', story: 'clubs', title: 'Clubs', who: A },
    { id: 'one-club', story: 'one-club', title: 'One club', who: A, states: [{ id: 'club-email', story: 'club-email', title: 'Club email', who: A }] },
    { id: 'groups', story: 'community-groups', title: 'Community groups', who: A },
    { id: 'site', story: 'space-page', title: 'Space page', who: A, states: [{ id: 'look', story: 'look', title: 'Look', who: A }] },
    { id: 'edit-page', story: 'edit-page', title: 'Edit a page', who: A },
    { id: 'own-front', story: 'front-page', title: 'On the front page', who: A },
    { id: 'people', story: 'people', title: 'People', who: A, states: [{ id: 'team', story: 'team', title: 'Team', who: A }] },
    { id: 'one-person', story: 'one-person', title: 'What one person has', who: A },
    { id: 'sales', story: 'sales', title: 'Sales', who: A, states: [{ id: 'payments', story: 'payments', title: 'Payments', who: A }] },
    { id: 'one-offer', story: 'one-offer', title: 'One offer beside the list', who: A },
    { id: 'one-coupon', story: 'one-coupon', title: 'One coupon', who: A, states: [{ id: 'coupons', story: 'coupons', title: 'Coupons', who: A }] },
    { id: 'shared', story: 'shared-studio', title: 'Shared Studio', who: A },
    { id: 'own-spaces', story: 'spaces', title: 'Spaces', who: A },
    { id: 'email', story: 'email', title: 'Email', who: A },
    { id: 'history', story: 'history', title: 'History', who: A },
  ]),
];

const BANDS: MapBand[] = [
  { stages: MEMBER_STAGES, width: 300, height: 650, device: 390 },
  { stages: ADMIN_STAGES, width: 640, height: 450, device: 1280 },
];

const LINKS: MapLink[] = [
  { from: 'discover', to: 'space', tap: 'Open space page' },
  { from: 'discover', to: 'program-visitor', tap: 'A program card' },
  { from: 'discover', to: 'join', tap: 'Join free' },
  { from: 'discover', to: 'login', tap: 'Sign in', listOnly: true },
  { from: 'space', to: 'join', tap: 'Join free', listOnly: true },
  { from: 'space', to: 'program-visitor', tap: 'A program', listOnly: true },
  { from: 'space', to: 'club-visitor', tap: 'A club' },
  { from: 'join', to: 'password', tap: 'Link in the email' },
  { from: 'join', to: 'login', tap: 'Sign in', listOnly: true },
  { from: 'password', to: 'welcome', tap: 'Save password' },
  { from: 'welcome', to: 'home-new', tap: 'Continue' },
  { from: 'login', to: 'forgot', tap: 'Forgot password?' },
  { from: 'forgot', to: 'login', tap: 'Back to sign in', listOnly: true },
  { from: 'login', to: 'home', tap: 'Sign in' },
  { from: 'home', to: 'calendar', tap: 'Calendar' },
  { from: 'home', to: 'step', tap: 'Start' },
  { from: 'home', to: 'club', tap: 'Your club' },
  { from: 'home', to: 'coaching', tap: 'Your coaching' },
  { from: 'home', to: 'community', tap: 'Community' },
  { from: 'home', to: 'meeting', tap: 'A meeting', listOnly: true },
  { from: 'calendar', to: 'meeting', tap: 'A meeting' },
  { from: 'program-visitor', to: 'checkout', tap: 'Get it' },
  { from: 'checkout', to: 'program', tap: 'Open what you bought', listOnly: true },
  { from: 'program', to: 'step', tap: 'Start', listOnly: true },
  { from: 'club', to: 'meeting', tap: 'A meeting' },
  { from: 'club', to: 'community', tap: 'Open club group' },
  { from: 'club-visitor', to: 'club', tap: 'Join club' },
  { from: 'community-visitor', to: 'join', tap: 'Join free' },
  { from: 'community-visitor', to: 'post-visitor', tap: 'A post' },
  { from: 'community', to: 'post', tap: 'A post' },
  { from: 'post', to: 'community', tap: 'Back to the group', listOnly: true },
  { from: 'community', to: 'home', tap: 'Home' },
  { from: 'community', to: 'messages', tap: 'Envelope' },
  { from: 'community', to: 'notifications', tap: 'Bell', listOnly: true },
  { from: 'messages', to: 'conversation', tap: 'A person' },
  { from: 'space-in', to: 'private-group', tap: 'A private group' },
  { from: 'space-in', to: 'billing', tap: 'Billing', listOnly: true },
  { from: 'space-in', to: 'step', tap: 'Start', listOnly: true },
  { from: 'notifications', to: 'notify', tap: 'Notification settings' },
  { from: 'profile', to: 'account', tap: 'Account tab' },
  { from: 'notify', to: 'profile', tap: 'Profile tab', listOnly: true },
  { from: 'account', to: 'billing', tap: 'Billing tab' },
  { from: 'organizations', to: 'new-organization', tap: 'New organization' },
  { from: 'new-organization', to: 'one-organization', tap: 'Create organization' },
  { from: 'organizations', to: 'one-organization', tap: 'An organization', listOnly: true },
  { from: 'one-organization', to: 'new-space', tap: 'New space', listOnly: true },
  { from: 'one-organization', to: 'closed-organization', tap: 'Close organization', listOnly: true },
  { from: 'closed', to: 'login', tap: 'Sign in', listOnly: true },
  { from: 'closed-in', to: 'account', tap: 'Get a copy of your data', listOnly: true },
  { from: 'one-organization', to: 'shared', tap: 'Open Studio', listOnly: true },
  { from: 'organizations', to: 'spaces', tap: 'Spaces', listOnly: true },
  { from: 'one-space', to: 'one-organization', tap: 'Its organization', listOnly: true },
  { from: 'spaces', to: 'one-space', tap: 'A space' },
  { from: 'spaces', to: 'new-space', tap: 'New space' },
  { from: 'spaces', to: 'all-people', tap: 'People', listOnly: true },
  { from: 'one-space', to: 'programs', tap: 'Open Studio' },
  { from: 'one-space', to: 'all-people', tap: 'Its admin' },
  { from: 'programs', to: 'one-program', tap: 'A program' },
  { from: 'programs', to: 'library', tap: 'Content library', listOnly: true },
  { from: 'library', to: 'one-file', tap: 'A file' },
  { from: 'library', to: 'edit-step', tap: 'A step' },
  { from: 'clubs', to: 'one-club', tap: 'A club' },
  { from: 'one-club', to: 'club-email', tap: 'Email' },
  { from: 'one-program', to: 'program-settings', tap: 'Settings' },
  { from: 'one-program', to: 'program-colours', tap: 'Colours' },
  { from: 'site', to: 'edit-page', tap: 'A page' },
  { from: 'site', to: 'look', tap: 'Look' },
  { from: 'site', to: 'own-front', tap: 'Front page' },
  { from: 'own-front', to: 'shared', tap: 'Shared Studio' },
  { from: 'shared', to: 'own-spaces', tap: 'Spaces' },
  { from: 'shared', to: 'email', tap: 'Email' },
  { from: 'shared', to: 'history', tap: 'History', listOnly: true },
  { from: 'own-spaces', to: 'programs', tap: 'Open Studio', listOnly: true },
  { from: 'people', to: 'team', tap: 'Team' },
  { from: 'sales', to: 'payments', tap: 'Payments' },
  { from: 'site', to: 'space', tap: 'View site', listOnly: true },
];

/** Not built yet. Delete a row when its screen gets a story above. */
const PLANS: MapPlan[] = [
];

export const JOURNEY_MAP: MapData = { bands: BANDS, links: LINKS, plans: PLANS };
