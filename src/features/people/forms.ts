// Studio People forms: add a person with an offer, grant an offer, revoke one access.
import { parser } from '@/lib/forms/commands';
import { FormError, type FormReader } from '@/lib/forms/formReader';
import { isEmail, normalizeEmail } from '@/lib/text/email';

export type PeopleCommand =
  | { op: 'add'; email: string; displayName: string; offerId: string }
  | { op: 'grant'; profileId: string; offerId: string }
  | { op: 'revoke'; profileId: string; grantId: string };

const offerId = (r: FormReader): string => {
  if (!r.raw('offerId')) throw new FormError('Choose an offer.');
  return r.required('offerId');
};

export const parsePeopleCommand = parser<PeopleCommand>({
  add: (r) => {
    const email = normalizeEmail(r.raw('email') ?? '');
    if (!isEmail(email)) throw new FormError('Enter their email.');
    if (!r.raw('displayName')) throw new FormError('Enter their name.');
    return { op: 'add', email, displayName: r.required('displayName'), offerId: offerId(r) };
  },
  grant: (r) => ({ op: 'grant', profileId: r.required('profileId'), offerId: offerId(r) }),
  revoke: (r) => ({ op: 'revoke', profileId: r.required('profileId'), grantId: r.required('grantId') }),
});
