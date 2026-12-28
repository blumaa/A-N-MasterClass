// Composition root for closing an organization (G50): real PayPal, its own mailbox, its own address.
import 'server-only';
import { stopSubscription } from '@/features/checkout/api/subscriptions';
import { continueClosing, type ClosingLeft } from '@/features/platform/api/closing';
import { getServiceRepo } from '@/lib/data/getRepo';
import type { OrganizationClosing } from '@/lib/data/types';
import { mailerFor } from '@/lib/email/mailers';
import { spaceProvider } from '@/lib/payments/spaceProvider';
import { organizationSite } from '@/lib/tenancy/organizationSite';
import { requestPlatformOrigin } from '@/lib/tenancy/requestPlatformOrigin';

export async function finishClosing(closing: OrganizationClosing): Promise<ClosingLeft> {
  const service = getServiceRepo();
  const { organizationId } = closing;
  const [hub, site] = await Promise.all([service.spaceById(organizationId), organizationSite(service, await requestPlatformOrigin(), organizationId)]);
  if (!hub) throw new Error(`organization ${organizationId} is gone`);
  return continueClosing(
    service,
    closing,
    {
      stop: async (sub, now) => {
        const choice = await spaceProvider(sub.spaceId);
        if (choice.kind !== 'ready') throw new Error(`no PayPal connection in space ${sub.spaceId}`);
        await stopSubscription(service, choice.provider, sub, now);
      },
      mailer: () => mailerFor(organizationId),
      name: hub.name,
      address: site?.origin ?? null,
    },
    new Date(),
  );
}
