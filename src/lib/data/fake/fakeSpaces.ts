// New space row for the fake repo. Same rules as public.spaces (slug format, reserved, unique).
import { RESERVED_SLUGS, SLUG_PATTERN } from '@/lib/tenancy/slug';
import { ConstraintError, SLUG_RESERVED } from '../errors';
import type { NewSpace } from '../repo';
import type { Space } from '../types';
import type { Db } from './db';

export function checkSlug(slug: string): void {
  if (!SLUG_PATTERN.test(slug)) throw new ConstraintError(`invalid slug: ${JSON.stringify(slug)}`);
}

export function insertSpace(db: Db, id: (prefix: string) => string, input: NewSpace): Space {
  checkSlug(input.slug);
  if (RESERVED_SLUGS.includes(input.slug)) throw new ConstraintError(SLUG_RESERVED);
  if (db.spaces.some((s) => s.slug === input.slug)) throw new ConstraintError('slug taken');
  const row: Space = { id: id('space'), ...input, status: 'draft', locale: 'en', libraryOn: false };
  db.spaces.push(row);
  return { ...row };
}
