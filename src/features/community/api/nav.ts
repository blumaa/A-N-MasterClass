// What a community member may open outside the forum (G30 top bar): Messages (with unread count)
// while DMs are on, the Events and Members tabs switched on by the viewer's access groups,
// Moderation for anyone who moderates a channel. `live`: topics that keep the frame fresh (badge, channels, access).
import type { Viewer } from '@/lib/auth/viewer';
import type { Repo } from '@/lib/data/repo';
import type { Product } from '@/lib/data/types';
import { liveTopic } from '@/lib/realtime/topics';
import { moderatedChannels, type CommunityAccess } from './access';
import { dmContext } from './chat';
import { unreadDms } from './dms';
import { seesLeaderboard } from './points';

export type CommunityNav = {
  directory: boolean;
  dms: { unread: number } | null;
  challenges: boolean;
  meetups: boolean;
  leaderboard: boolean;
  reports: boolean;
  /** Realtime topics for the community frame. Empty for signed-out viewers. */
  live: string[];
};

export async function communityNav(
  repo: Repo,
  viewer: Viewer,
  community: Product,
  access: CommunityAccess,
  now: Date,
): Promise<CommunityNav> {
  const [dm, settings, channels] = await Promise.all([
    dmContext(repo, viewer, community, now),
    repo.communitySettings(community.id),
    repo.channels(community.id),
  ]);
  const me = viewer.profile?.id;
  // Independent reads: one wave, not two.
  const [moderated, unread] = await Promise.all([
    me ? moderatedChannels(repo, access, channels, me) : [],
    dm?.enabled ? unreadDms(repo, viewer, community, now) : null,
  ]);
  const moderates = moderated.length > 0;
  const dms = unread === null ? null : { unread };
  return {
    directory: access.directory,
    dms,
    challenges: access.challenges,
    meetups: access.meetups,
    leaderboard: seesLeaderboard(settings, access),
    reports: moderates,
    live: me ? [liveTopic.community(community.id), ...(dms ? [liveTopic.inbox(me)] : [])] : [],
  };
}
