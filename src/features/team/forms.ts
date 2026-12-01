// Studio Team forms (G15): invite by email with a role, change a role, remove. Never the owner role.
import { STAFF_ROLES, type StaffRole } from '@/lib/auth/capabilities';
import { parser } from '@/lib/forms/commands';
import { FormError } from '@/lib/forms/formReader';
import { isEmail, normalizeEmail } from '@/lib/text/email';

export type TeamCommand =
  | { op: 'invite'; email: string; displayName: string; role: StaffRole }
  | { op: 'setRole'; profileId: string; role: StaffRole }
  | { op: 'remove'; profileId: string };

export const parseTeamCommand = parser<TeamCommand>({
  invite: (r) => {
    const email = normalizeEmail(r.raw('email') ?? '');
    if (!isEmail(email)) throw new FormError('Enter their email.');
    if (!r.raw('displayName')) throw new FormError('Enter their name.');
    return { op: 'invite', email, displayName: r.required('displayName'), role: r.oneOf('role', STAFF_ROLES) };
  },
  setRole: (r) => ({ op: 'setRole', profileId: r.required('profileId'), role: r.oneOf('role', STAFF_ROLES) }),
  remove: (r) => ({ op: 'remove', profileId: r.required('profileId') }),
});
