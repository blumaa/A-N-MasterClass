// Words of the History page (G47): a stored change row as one sentence plus its details.
import { ROLE_LABELS } from '@/lib/labels';
import type { ChangeLogEntry, FieldChange } from '@/lib/data/types';
import { SPACE_STATUS_LABELS } from './spaceStatus';

/** Table name -> what people call it. */
const WHAT: Record<string, string> = {
  spaces: 'space',
  space_branding: 'look',
  space_domains: 'web address',
  space_members: 'team member',
  access_groups: 'access level',
  channels: 'group',
  community_settings: 'community settings',
  products: 'product',
  offers: 'offer',
  coupons: 'coupon',
  pages: 'page',
  site_nav: 'menu',
  lessons: 'lesson',
  steps: 'step',
  program_lessons: 'program content: lesson',
  lesson_steps: 'lesson content: step',
  parts: 'step content',
  resources: 'library item',
  coaching_programs: 'coaching details',
  meetups: 'meeting',
  challenges: 'challenge',
  grants: 'access for a person',
  payment_credentials: 'PayPal connection',
  organization_mail: 'sending mailbox',
  posts: 'post',
  comments: 'reply',
};

const FIELDS: Record<string, string> = {
  slug: 'Short name',
  host: 'Domain',
  price_cents: 'Price',
  percent_off: 'Discount (%)',
  amount_off_cents: 'Discount',
  privacy: 'Who sees it',
  read_only: 'Only admins post',
  on_front_page: 'On the front page',
  is_primary: 'Main address',
  env: 'PayPal mode',
};

const MODERATED: Record<string, string> = {
  hide: 'hid',
  unhide: 'showed again',
  lock: 'closed for replies',
  unlock: 'opened for replies',
  approve: 'approved',
  reject: 'rejected',
};

const VALUES: Record<string, string> = { true: 'Yes', false: 'No' };

const words = (raw: string): string => {
  const text = raw.replaceAll('_', ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};
const lookup = (table: Record<string, string>, key: string): string | undefined => (Object.hasOwn(table, key) ? table[key] : undefined);

/** Plain columns read as words: logo_path -> Logo. */
const fieldLabel = (field: string): string => lookup(FIELDS, field) ?? words(field.replace(/_(path|id|cents)$/, ''));

function valueLabel(what: string, field: string, value: string | null | undefined): string {
  if (value === null || value === undefined || value === '') return 'nothing';
  if (field.endsWith('_cents')) return (Number(value) / 100).toFixed(2);
  if (field === 'role') return lookup(ROLE_LABELS, value) ?? words(value);
  if (field === 'status') return (what === 'spaces' ? lookup(SPACE_STATUS_LABELS, value) : undefined) ?? words(value);
  if (field === 'privacy' || field === 'env') return words(value);
  return lookup(VALUES, value) ?? value;
}

const detail = (what: string, c: FieldChange): string =>
  c.from === undefined && c.to === undefined
    ? fieldLabel(c.field)
    : `${fieldLabel(c.field)}: ${valueLabel(what, c.field, c.from)} → ${valueLabel(what, c.field, c.to)}`;

export type ChangeText = { title: string; details: string[] };

export function changeText(entry: ChangeLogEntry): ChangeText {
  const { action, what, label, changes } = entry;
  const who = entry.actorName ?? 'Someone who left';
  const thing = what === 'spaces' && action !== 'removed' && entry.spaceId === entry.organizationId ? 'organization' : (lookup(WHAT, what) ?? words(what).toLowerCase());
  if (what === 'organization_closing') return { title: `${who} closed the organization`, details: [] };
  const moderated = what === 'posts' || what === 'comments' ? lookup(MODERATED, changes[0]?.field ?? '') : undefined;
  return {
    title: `${who} ${moderated ?? action} ${thing}${label ? ` “${label}”` : ''}`,
    details: moderated ? [] : changes.map((c) => detail(what, c)),
  };
}
