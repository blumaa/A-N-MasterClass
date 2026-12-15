// What a community member may open outside the forum (G30 top bar): the Events and Members tabs
// switched on by the viewer's access groups, Moderation for anyone who moderates a channel. `live`: topics that keep the frame fresh (badge, channels, access).
import type { Viewer } from '@/lib/auth/viewer';
import type { Repo } from '@/lib/data/repo';
import type { Product } from '@/lib/data/types';
import { liveTopic } from '@/lib/realtime/topics';
import { moderatedChannels, type CommunityAccess } from './access';
import { seesLeaderboard } from './points';

export type CommunityNav = {
  directory: boolean;
  challenges: boolean;
  meetups: boolean;
  leaderboard: boolean;
  reports: boolean;
  /** Realtime topics for the community frame (inbox: the envelope badge). Empty for signed-out viewers. */
  live: string[];
};

export async function communityNav(repo: Repo, viewer: Viewer, community: Product, access: CommunityAccess): Promise<CommunityNav> {
  const me = viewer.profile?.id;
  const [settings, moderated] = await Promise.all([
    repo.communitySettings(community.id),
    me ? repo.channels(community.id).then((channels) => moderatedChannels(repo, access, channels, me)) : [],
  ]);
  return {
    directory: access.directory,
    challenges: access.challenges,
    meetups: access.meetups,
    leaderboard: seesLeaderboard(settings, access),
    reports: moderated.length > 0,
    live: me ? [liveTopic.community(community.id), liveTopic.inbox(me)] : [],
  };
}
