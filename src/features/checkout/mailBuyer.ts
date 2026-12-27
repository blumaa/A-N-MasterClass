// Sends the new buyer's email from the organization's mailbox, after the response.
import 'server-only';
import { after } from 'next/server';
import { getServiceRepo } from '@/lib/data/getRepo';
import { sendAll } from '@/lib/email/mail';
import { mailerFor } from '@/lib/email/mailers';
import { spaceSite } from '@/lib/tenancy/organizationSite';
import { requestPlatformOrigin } from '@/lib/tenancy/requestPlatformOrigin';
import type { NewBuyer } from './api/buyer';
import { buyerMail } from './api/buyerMail';

export async function mailBuyer(spaceId: string, buyer: NewBuyer): Promise<void> {
  const platformOrigin = await requestPlatformOrigin();
  after(async () => {
    const repo = getServiceRepo();
    const space = await repo.spaceById(spaceId);
    const [site, send] = await Promise.all([spaceSite(repo, platformOrigin, spaceId), space && mailerFor(space.organizationId)]);
    if (site && send) await sendAll([buyerMail(site, buyer)], send);
  });
}
