// Closing an organization (G50), platform owner only. Its short name is typed to close it and to delete it.
import { parser } from '@/lib/forms/commands';
import { FormError, type FormReader } from '@/lib/forms/formReader';

export type ClosingCommand = { op: 'closeOrganization' | 'continueClosing' | 'deleteOrganization'; slug: string };

function typedSlug(r: FormReader): string {
  const slug = r.required('slug');
  if ((r.raw('confirm') ?? '').trim().toLowerCase() !== slug) throw new FormError(`Type ${slug} to confirm.`);
  return slug;
}

export const parseClosingCommand = parser<ClosingCommand>({
  closeOrganization: (r) => ({ op: 'closeOrganization', slug: typedSlug(r) }),
  continueClosing: (r) => ({ op: 'continueClosing', slug: r.required('slug') }),
  deleteOrganization: (r) => ({ op: 'deleteOrganization', slug: typedSlug(r) }),
});
