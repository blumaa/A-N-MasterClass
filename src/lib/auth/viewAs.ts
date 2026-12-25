// Staff preview of their own site (G30, G38): a host cookie, read on every space page. Server only.
// Not a permission: it only takes things away from the person who set it, so nobody is refused.
// Cookies are host-scoped, so the switch holds per site until the shared login domain (G17).
import 'server-only';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { sessionProfileId } from './session';
import { parseViewAs, type ViewAs } from './viewAsMode';

const VIEW_AS_COOKIE = 'mc_view_as';

export const viewAsMode = cache(async (): Promise<ViewAs | null> => parseViewAs((await cookies()).get(VIEW_AS_COOKIE)?.value));

/** The person whose purchases stay hidden on this request: whoever views as someone who hasn't paid. */
export const unpaidProfileId = cache(async (): Promise<string | null> => ((await viewAsMode()) === 'unpaid' ? sessionProfileId() : null));

/** Server Actions only. Null switches back. */
export async function setViewAs(mode: ViewAs | null): Promise<void> {
  const jar = await cookies();
  if (mode) jar.set(VIEW_AS_COOKIE, mode, { httpOnly: true, sameSite: 'lax', path: '/' });
  else jar.delete(VIEW_AS_COOKIE);
}
