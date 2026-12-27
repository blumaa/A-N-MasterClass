// Platform forms (G1). Super admin: create a space with its owner, change status, attach/detach a
// domain, make a domain primary, copy a fresh sign-in link for an owner or a platform person, add
// people with a platform role. Creator: create an own space,
// change its status. Commands on an existing space name it by slug.
import { PLATFORM_ROLES, SPACE_STATUSES, type PlatformRole, type SpaceStatus } from '@/lib/data/types';
import { flag, parser } from '@/lib/forms/commands';
import { FormError, type FormReader } from '@/lib/forms/formReader';
import { isValidSlug } from '@/lib/tenancy/slug';
import { isEmail, normalizeEmail } from '@/lib/text/email';
import { slugify } from '@/lib/text/slugify';

export type NewSpaceInput = { organizationId: string; name: string; slug: string; ownerEmail: string; ownerName: string; isTest: boolean };

/** role null = no platform role (removes the person from the list). */
export type PeopleCommand =
  | { op: 'addPerson'; email: string; role: PlatformRole }
  | { op: 'setRole'; email: string; role: PlatformRole | null }
  | { op: 'personLink'; profileId: string };

export type CreatorCommand =
  | { op: 'createOwn'; organizationId: string; name: string; slug: string; ownerName: string }
  | { op: 'setOwnStatus'; slug: string; status: SpaceStatus };

export type SpacesCommand =
  | ({ op: 'create' } & NewSpaceInput)
  | { op: 'setStatus'; slug: string; status: SpaceStatus }
  | { op: 'addDomain'; slug: string; host: string; isPrimary: boolean }
  | { op: 'removeDomain'; slug: string; host: string }
  | { op: 'makePrimary'; slug: string; host: string }
  | { op: 'ownerLink'; slug: string; profileId: string };

export type PlatformCommand = SpacesCommand | PeopleCommand | CreatorCommand;

/** Bare host with at least one dot: labels of letters, digits, inner hyphens. */
const DOMAIN = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

function readHost(r: FormReader): string {
  const host = (r.raw('host') ?? '').toLowerCase();
  if (!DOMAIN.test(host)) throw new FormError('Enter a domain like courses.example.com (no https:// or path).');
  return host;
}

function readEmail(r: FormReader): string {
  const email = normalizeEmail(r.raw('email') ?? '');
  if (!isEmail(email)) throw new FormError('Enter their email.');
  return email;
}

/** Name plus short name (slug). A blank slug comes from the name; a typed one is tidied
 *  (case, spaces, symbols). A web address or reserved word is refused with what to do instead. */
function nameAndSlug(r: FormReader): { name: string; slug: string } {
  const name = r.required('name');
  const typed = (r.raw('slug') ?? '').trim();
  if (/[./:]/.test(typed)) {
    const suggestion = slugify(typed.replace(/^[a-z]+:\/\//i, '').split(/[./]/)[0] ?? '');
    throw new FormError(
      `Short name “${typed}” is a web address. Use a short name like “${suggestion || 'my-space'}”; connect the domain on the space page after creating it.`,
    );
  }
  const slug = slugify(typed || name);
  if (!slug) throw new FormError('Add a short name: lowercase letters, digits and hyphens, like “old-time-fiddle”.');
  if (!isValidSlug(slug)) throw new FormError(`Short name “${slug}” is reserved. Pick another.`);
  return { name, slug };
}

function newSpace(r: FormReader): NewSpaceInput {
  const { name, slug } = nameAndSlug(r);
  const ownerEmail = normalizeEmail(r.raw('ownerEmail') ?? '');
  if (!isEmail(ownerEmail)) throw new FormError('Enter the owner’s email.');
  return { organizationId: r.required('organizationId'), name, slug, ownerEmail, ownerName: r.required('ownerName'), isTest: flag(r, 'isTest') };
}

export const parsePlatformCommand = parser<PlatformCommand>({
  create: (r) => ({ op: 'create', ...newSpace(r) }),
  setStatus: (r) => ({ op: 'setStatus', slug: r.required('slug'), status: r.oneOf('status', SPACE_STATUSES) }),
  addDomain: (r) => ({ op: 'addDomain', slug: r.required('slug'), host: readHost(r), isPrimary: flag(r, 'isPrimary') }),
  removeDomain: (r) => ({ op: 'removeDomain', slug: r.required('slug'), host: readHost(r) }),
  makePrimary: (r) => ({ op: 'makePrimary', slug: r.required('slug'), host: readHost(r) }),
  ownerLink: (r) => ({ op: 'ownerLink', slug: r.required('slug'), profileId: r.required('profileId') }),
  addPerson: (r) => ({ op: 'addPerson', email: readEmail(r), role: r.oneOf('role', PLATFORM_ROLES) }),
  setRole: (r) => ({ op: 'setRole', email: readEmail(r), role: r.raw('role') ? r.oneOf('role', PLATFORM_ROLES) : null }),
  personLink: (r) => ({ op: 'personLink', profileId: r.required('profileId') }),
  createOwn: (r) => ({ op: 'createOwn', organizationId: r.required('organizationId'), ...nameAndSlug(r), ownerName: r.required('ownerName') }),
  setOwnStatus: (r) => ({ op: 'setOwnStatus', slug: r.required('slug'), status: r.oneOf('status', SPACE_STATUSES) }),
});

/** Join Discover Kinbaku (G29): the email, normalized; null when not an email. */
export function parseJoinEmail(form: FormData): string | null {
  const value = form.get('email');
  const email = normalizeEmail(typeof value === 'string' ? value : '');
  return isEmail(email) ? email : null;
}
