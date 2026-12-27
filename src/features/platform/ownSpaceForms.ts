// Forms of the Spaces page in an organization's Studio (G48): an admin makes a space, publishes or hides an own one.
import { parser } from '@/lib/forms/commands';
import { nameAndSlug } from './forms';

/** An own space is opened or hidden; it never goes back to a draft (SQL spaces_admin_limits). */
export const OWN_STATUSES = ['live', 'archived'] as const;

export type OwnSpaceCommand =
  | { op: 'create'; name: string; slug: string }
  | { op: 'setStatus'; slug: string; status: (typeof OWN_STATUSES)[number] };

export const parseOwnSpaceCommand = parser<OwnSpaceCommand>({
  create: (r) => ({ op: 'create', ...nameAndSlug(r) }),
  setStatus: (r) => ({ op: 'setStatus', slug: r.required('slug'), status: r.oneOf('status', OWN_STATUSES) }),
});
