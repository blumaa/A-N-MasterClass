// Moderation part of the fake repo: channel moderators, reports, post approval, moderation log.
// Same rules as supabase/migrations/*_moderation.sql and *_moderation_review.sql (target triggers).
import { ALWAYS_REACH, can } from '@/lib/auth/capabilities';
import { grantIsActive } from '../grants';
import { ALREADY_REPORTED, ConstraintError, REPORT_TARGET_MISSING } from '../errors';
import { REPORT_REASON_MAX, REPORT_REASON_RANGE } from '../limits';
import type { Repo } from '../repo';
import type { Channel, Report, ReportTarget } from '../types';
import type { Db } from './db';
import { organizationAdmins } from './fakeSpaces';

type ModerationRepo = Pick<
  Repo,
  | 'channelModerators'
  | 'channelModeratorIds'
  | 'setChannelModerator'
  | 'reports'
  | 'report'
  | 'createReport'
  | 'resolveReports'
  | 'reportReporters'
  | 'postApprovalMembers'
  | 'setPostApproval'
  | 'moderationLog'
  | 'logModeration'
  | 'changeLog'
>;

/** Stored row: the reporter stays out of Report (SQL: no column grant). */
export type FakeReport = Report & { reporterId: string };

const withoutReporter = ({ reporterId: _, ...row }: FakeReport): Report => ({ ...row });

export function createFakeModerationRepo(db: Db, id: (prefix: string) => string): ModerationRepo {
  const postChannel = (postId: string | undefined) => db.posts.find((p) => p.id === postId)?.channelId;
  const targetChannel: Record<ReportTarget, (targetId: string) => string | null | undefined> = {
    post: (targetId) => postChannel(targetId),
    comment: (targetId) => {
      const c = db.comments.find((row) => row.id === targetId);
      return c?.targetType === 'post' ? postChannel(c.targetId) : undefined;
    },
    message: (targetId) => db.messages.find((m) => m.id === targetId)?.channelId,
  };

  const channelOf = (type: ReportTarget, targetId: string) => {
    const channel = db.channels.find((c) => c.id === targetChannel[type](targetId));
    if (!channel) throw new ConstraintError(REPORT_TARGET_MISSING);
    return channel;
  };

  // Mirrors reaches_community_of, channel_visible_of, can_moderate_channel_of.
  const reaches = (communityId: string, spaceId: string, who: string) =>
    db.members.some(
      (m) =>
        m.spaceId === spaceId &&
        m.profileId === who &&
        (ALWAYS_REACH.includes(m.role) || db.communityStaff.some((s) => s.communityId === communityId && s.profileId === who)),
    );
  const groupSpace = (channel: Channel) => db.accessGroups.find((g) => g.id === channel.accessGroupId)?.spaceId ?? null;
  const readsChannel = (channel: Channel, spaceId: string, who: string) => {
    if (reaches(channel.communityId, spaceId, who)) return true;
    if (groupSpace(channel) === null && organizationAdmins(db, spaceId).includes(who)) return true;
    const defaultId = db.accessGroups.find((g) => g.communityId === channel.communityId && g.isDefault)?.id;
    const now = new Date();
    const inGroup = db.grants.some(
      (g) =>
        g.productId === channel.communityId &&
        g.profileId === who &&
        grantIsActive(g, now) &&
        (g.accessGroupId ?? defaultId) === channel.accessGroupId,
    );
    const invited = db.channelMembers.some((m) => m.channelId === channel.id && m.profileId === who);
    return inGroup && (channel.privacy === 'public' || invited);
  };

  return {
    async channelModeratorIds(channelId) {
      const channel = db.channels.find((c) => c.id === channelId);
      const community = channel && db.products.find((p) => p.id === channel.communityId);
      if (!channel || !community) return [];
      const staff = db.members
        .filter((m) => m.spaceId === community.spaceId && can(m.role, 'community.moderate'))
        .filter((m) => reaches(community.id, community.spaceId, m.profileId))
        .map((m) => m.profileId);
      // A group a space owns: that space's staff. Any other group of the hub: every admin of the organization.
      const own = groupSpace(channel);
      const shared = own === null
        ? organizationAdmins(db, community.spaceId)
        : db.members.filter((m) => m.spaceId === own && can(m.role, 'community.moderate')).map((m) => m.profileId);
      const picked = db.channelModerators
        .filter((m) => m.channelId === channelId && readsChannel(channel, community.spaceId, m.profileId))
        .map((m) => m.profileId);
      return [...new Set([...staff, ...shared, ...picked])];
    },
    channelModerators: async (channelId) =>
      db.channelModerators.filter((m) => m.channelId === channelId).map((m) => m.profileId),
    async setChannelModerator(channelId, profileId, on) {
      if (!db.channels.some((c) => c.id === channelId)) throw new Error('channel not found');
      db.channelModerators = db.channelModerators.filter((m) => !(m.channelId === channelId && m.profileId === profileId));
      if (on) db.channelModerators.push({ channelId, profileId });
    },

    reports: async (communityId) =>
      db.reports
        .filter((r) => r.communityId === communityId)
        .toSorted((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .map(withoutReporter),
    async report(rid) {
      const row = db.reports.find((r) => r.id === rid);
      return row ? withoutReporter(row) : null;
    },
    async createReport(input) {
      const channel = channelOf(input.targetType, input.targetId);
      if (input.reason !== null && (input.reason.trim().length === 0 || input.reason.length > REPORT_REASON_MAX)) {
        throw new ConstraintError(REPORT_REASON_RANGE);
      }
      const same = (r: FakeReport) =>
        r.reporterId === input.reporterId && r.targetType === input.targetType && r.targetId === input.targetId;
      if (db.reports.some(same)) throw new ConstraintError(ALREADY_REPORTED);
      db.reports.push({
        ...input,
        id: id('report'),
        communityId: channel.communityId,
        channelId: channel.id,
        status: 'open',
        resolvedBy: null,
        resolvedAt: null,
      });
    },
    async resolveReports(ids, resolution) {
      const wanted = new Set(ids);
      for (const r of db.reports) if (wanted.has(r.id) && r.status === 'open') Object.assign(r, resolution);
    },
    reportReporters: async (communityId) =>
      Object.fromEntries(db.reports.filter((r) => r.communityId === communityId).map((r) => [r.id, r.reporterId])),

    postApprovalMembers: async (communityId) =>
      db.postApprovalMembers.filter((a) => a.communityId === communityId).map((a) => a.profileId),
    async setPostApproval(communityId, profileId, on) {
      db.postApprovalMembers = db.postApprovalMembers.filter((a) => !(a.communityId === communityId && a.profileId === profileId));
      if (on) db.postApprovalMembers.push({ communityId, profileId });
    },

    moderationLog: async (communityId) =>
      db.moderationLog
        .filter((r) => r.communityId === communityId)
        .toSorted((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    changeLog: async ({ id: spaceId, organizationId }, limit) =>
      db.changeLog
        .filter((r) => r.organizationId === organizationId && (r.spaceId === spaceId || (r.spaceId === null && spaceId === organizationId)))
        .toSorted((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit),
    async logModeration(entry) {
      const channel = channelOf(entry.targetType, entry.targetId);
      db.moderationLog.push({ ...entry, id: id('modlog'), communityId: channel.communityId, channelId: channel.id });
    },
  };
}
