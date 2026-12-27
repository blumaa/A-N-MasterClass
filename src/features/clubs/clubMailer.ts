// Mailer for the club emails of an organization, on the current request's platform.
import 'server-only';
import { getServiceRepo } from '@/lib/data/getRepo';
import { emailSetup } from '@/lib/email/emailSetup';
import { organizationSite } from '@/lib/tenancy/organizationSite';
import { requestPlatformOrigin } from '@/lib/tenancy/requestPlatformOrigin';
import type { ClubMailerOf } from './api/clubMail';

export const clubMailerOf: ClubMailerOf = async (organizationId) => {
  const setup = emailSetup();
  const organization = setup && (await organizationSite(getServiceRepo(), await requestPlatformOrigin(), organizationId));
  return organization && { ...setup, organization };
};
