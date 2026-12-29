// Club forms (Studio, join/leave) -> commands.
import { body, parser, productPatch, titleAndSlug } from '@/lib/forms/commands';
import { FormError, type FormReader as Reader } from '@/lib/forms/formReader';
import type { MembershipCommand } from './api/member';
import type { EmailClubCommand } from './api/emailClub';
import type { ClubCommand } from './api/studio';
import { CLUB_EMAIL_LIMITS } from './emailLimits';

const STUDIO: Record<ClubCommand['op'], (r: Reader) => ClubCommand> = {
  createClub: (r) => ({ op: 'createClub', ...titleAndSlug(r) }),
  updateProduct: (r) => ({ op: 'updateProduct', productId: r.required('productId'), patch: productPatch(r) }),
  removeMember: (r) => ({ op: 'removeMember', productId: r.required('productId'), profileId: r.required('profileId') }),
  deleteClub: (r) => ({ op: 'deleteClub', productId: r.required('productId') }),
};

export const clubCommandFromForm = parser<ClubCommand>(STUDIO);

export const membershipFromForm = parser<MembershipCommand>({
  join: (r) => ({ op: 'join', clubId: r.required('clubId') }),
  leave: (r) => ({ op: 'leave', clubId: r.required('clubId') }),
  emails: (r) => {
    const on = r.all('on');
    return { op: 'emails', clubId: r.required('clubId'), emailReminders: on.includes('reminders'), emailMessages: on.includes('messages') };
  },
});

function message(r: Reader) {
  const [subject, text] = [r.required('subject'), body(r)];
  if (subject.length > CLUB_EMAIL_LIMITS.subject) throw new FormError(`Subject: ${CLUB_EMAIL_LIMITS.subject} characters at most.`);
  if (text.length > CLUB_EMAIL_LIMITS.body) throw new FormError(`Message: ${CLUB_EMAIL_LIMITS.body.toLocaleString('en')} characters at most.`);
  return { clubId: r.required('clubId'), subject, body: text };
}

export const emailClubFromForm = parser<EmailClubCommand>({
  test: (r) => ({ op: 'test', ...message(r) }),
  send: (r) => ({ op: 'send', ...message(r) }),
});
