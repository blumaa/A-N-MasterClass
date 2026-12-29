// New space row for the fake repo. Same rules as public.spaces (slug format, reserved, unique).
import { isHubSpace } from '@/config/platform';
import { RESERVED_SLUGS, SLUG_PATTERN } from '@/lib/tenancy/slug';
import { ConstraintError, SLUG_RESERVED, SPACE_NEEDS_ORGANIZATION } from '../errors';
import type { NewSpace } from '../repo';
import type { Space } from '../types';
import type { Db } from './db';
import { refuseClosed } from './fakeClosingRepo';

export function checkSlug(slug: string): void {
  if (!SLUG_PATTERN.test(slug)) throw new ConstraintError(`invalid slug: ${JSON.stringify(slug)}`);
}

export function checkNewSlug(db: Db, slug: string): void {
  checkSlug(slug);
  if (RESERVED_SLUGS.includes(slug)) throw new ConstraintError(SLUG_RESERVED);
  if (db.spaces.some((s) => s.slug === slug)) throw new ConstraintError('slug taken');
}

export function insertSpace(db: Db, id: (prefix: string) => string, input: NewSpace): Space {
  checkNewSlug(db, input.slug);
  // SQL: trigger spaces_organization.
  refuseClosed(db, input.organizationId);
  if (!db.spaces.some((s) => s.id === input.organizationId && isHubSpace(s))) throw new ConstraintError(SPACE_NEEDS_ORGANIZATION);
  const row: Space = { id: id('space'), ...input, status: 'draft', locale: 'en', libraryOn: false, frontPageText: null };
  db.spaces.push(row);
  return { ...row };
}

/** Admins of every space of the organization; none when the space is not its hub. SQL: is_organization_admin_of. */
export function organizationAdmins(db: Db, hubId: string): string[] {
  const spaces = new Set(db.spaces.filter((s) => s.organizationId === hubId).map((s) => s.id));
  return [...new Set(db.members.filter((m) => m.role === 'owner' && spaces.has(m.spaceId)).map((m) => m.profileId))];
}
