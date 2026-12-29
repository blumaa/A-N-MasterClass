// Space and organization that live on the address of this request together (G55), else null.
import 'server-only';
import { headers } from 'next/headers';
import { cache } from 'react';
import { platformHost } from '@/config/platform';
import { findHost } from './findHost';
import { requestHost } from './requestHost';
import { resolveHost } from './resolveHost';

export type SharedAddress = { space: string; organization: string };

export const sharedAddress = cache(async (): Promise<SharedAddress | null> => {
  const resolution = resolveHost(requestHost(await headers()), platformHost());
  if (resolution.kind !== 'custom') return null;
  const found = await findHost(resolution.host);
  return found?.organizationSlug ? { space: found.slug, organization: found.organizationSlug } : null;
});
