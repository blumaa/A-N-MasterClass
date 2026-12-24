// Club forms (Studio, join/leave) -> commands.
import { parser, productPatch, titleAndSlug } from '@/lib/forms/commands';
import type { FormReader as Reader } from '@/lib/forms/formReader';
import type { MembershipCommand } from './api/member';
import type { ClubCommand } from './api/studio';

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
});
