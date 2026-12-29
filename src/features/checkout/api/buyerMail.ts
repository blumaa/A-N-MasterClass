// Email to a new buyer (G4): the link that opens their account. Also reaches someone who closed the page after paying.
import { renderEmail } from '@/lib/email/layout';
import type { Mail } from '@/lib/email/mail';
import { claimPath } from '@/lib/routes';
import type { Site } from '@/lib/tenancy/organizationSite';
import type { NewBuyer } from './buyer';

export const buyerMail = (site: Site, { email, claimToken }: NewBuyer): Mail => ({
  fromName: site.name,
  to: email,
  subject: `Your account at ${site.name}`,
  ...renderEmail({
    heading: `Thank you for buying at ${site.name}`,
    body: 'Your account is ready. Choose a password to open what you bought, on any device.\n\nThe link works once, for 10 days. Already chose a password? Then just sign in.',
    button: { href: site.origin + claimPath(claimToken), label: 'Open my account' },
    footer: { note: `You get this because this email address was used to buy at ${site.name}.` },
  }),
});
