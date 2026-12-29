// Supabase adapter for the Repo port: one module per domain, merged here.
// The type check below fails if any Repo method has no Supabase implementation.
import type { Repo } from '@/lib/data/repo';
import { createCertificateRepo } from './certificate';
import { createChatRepo } from './chat';
import { createClubRepo } from './club';
import { createCoachingRepo } from './coaching';
import { createCommerceRepo } from './commerce';
import { createCommunityRepo } from './community';
import { createCouponRepo } from './coupon';
import { createCommunityFilesRepo } from './communityFiles';
import { createContentRepo } from './content';
import type { RepoCtx } from './context';
import { createCoreRepo } from './core';
import { createEventsRepo } from './events';
import { createClosingRepo } from './closing';
import { createMailRepo } from './mail';
import { createMemberDataRepo } from './memberData';
import { createModerationRepo } from './moderation';
import { createPushRepo } from './push';
import { createQuizRepo } from './quiz';
import { createSiteRepo } from './site';
import { createSubscriptionRepo } from './subscription';
import { createPeopleRepo } from './people';
import { createTeamRepo } from './team';
import { createPlatformPeopleRepo } from './platformPeople';

export type { RepoCtx };

export function createSupabaseRepo(ctx: RepoCtx): Repo {
  return {
    ...createCoreRepo(ctx),
    ...createContentRepo(ctx),
    ...createSiteRepo(ctx),
    ...createCommerceRepo(ctx),
    ...createCouponRepo(ctx),
    ...createSubscriptionRepo(ctx),
    ...createCommunityRepo(ctx),
    ...createCommunityFilesRepo(ctx),
    ...createChatRepo(ctx),
    ...createClubRepo(ctx),
    ...createEventsRepo(ctx),
    ...createCoachingRepo(ctx),
    ...createModerationRepo(ctx),
    ...createPushRepo(ctx),
    ...createQuizRepo(ctx),
    ...createCertificateRepo(ctx),
    ...createMemberDataRepo(ctx),
    ...createClosingRepo(ctx),
    ...createMailRepo(ctx),
    ...createTeamRepo(ctx),
    ...createPlatformPeopleRepo(ctx),
    ...createPeopleRepo(ctx),
  };
}
