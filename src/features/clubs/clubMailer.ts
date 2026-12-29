// Mailer for the club emails of an organization, on the current request's platform.
import 'server-only';
import { getServiceRepo } from '@/lib/data/getRepo';
import { emailLinkSecret, mailerFor } from '@/lib/email/mailers';
import { organizationSite } from '@/lib/tenancy/organizationSite';
import { requestPlatformOrigin } from '@/lib/tenancy/requestPlatformOrigin';
import type { ClubMailerOf } from './api/clubMail';

export const clubMailerOf: ClubMailerOf = async (organizationId) => {
  const secret = emailLinkSecret();
  const send = secret && (await mailerFor(organizationId));
  const organization = send && (await organizationSite(getServiceRepo(), await requestPlatformOrigin(), organizationId));
  return secret && send && organization ? { secret, send, organization } : null;
};
