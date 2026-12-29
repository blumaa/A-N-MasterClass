// Forms of a space's own part of its organization's front page (G48).
import { flag, parser } from '@/lib/forms/commands';
import { FormError } from '@/lib/forms/formReader';

/** SQL checks the same length on spaces.front_page_text. */
export const FRONT_PAGE_TEXT_MAX = 300;

export type FrontPageCommand = { op: 'setText'; text: string | null } | { op: 'setProduct'; productId: string; on: boolean };

export const parseFrontPageCommand = parser<FrontPageCommand>({
  setText: (r) => {
    const text = r.raw('text') || null;
    if (text && text.length > FRONT_PAGE_TEXT_MAX) throw new FormError(`Keep the text under ${FRONT_PAGE_TEXT_MAX} characters.`);
    return { op: 'setText', text };
  },
  setProduct: (r) => ({ op: 'setProduct', productId: r.required('productId'), on: flag(r, 'on') }),
});
