// Repo over in-memory tables. Enforces the same constraints as the SQL schema
// (unique slug, one active grant, vimeo id digits, cascades) so fakes fail like Postgres.
import { isLookId } from '@/tokens/looks';
import { isAvatarPath, isSiteImagePath } from '@/lib/storage/siteImages';
import { ALREADY_MEMBER, CERTIFICATES_PROGRAM_ONLY, ConstraintError, FILE_OUTSIDE_FOLDER, HOST_TAKEN, ONE_COMMUNITY, ONE_PRIMARY_DOMAIN } from '../errors';
import { grantIsActive } from '../grants';
import type { Direction, Reorderable, Repo } from '../repo';
import type { Grant, Product, Profile } from '../types';
import { HEADER_DISPLAYS } from '../types';
import type { Db } from './db';
import { createFakeContentRepo } from './fakeContentRepo';
import { byPosition, must, nextPosition, type Positioned } from './rows';
import { createFakeCoachingRepo } from './fakeCoachingRepo';
import { createFakeChatRepo, DEFAULT_GROUP_TITLE } from './fakeChatRepo';
import { clubTriggers, createFakeClubRepo, grantJoinsClub } from './fakeClubRepo';
import { createFakeCommerceRepo } from './fakeCommerceRepo';
import { createFakeCouponRepo } from './fakeCouponRepo';
import { createFakeSubscriptionRepo } from './fakeSubscriptionRepo';
import { createFakeCommunityRepo } from './fakeCommunityRepo';
import { createFakeCommunityFiles } from './fakeCommunityFiles';
import { createFakeEventsRepo } from './fakeEventsRepo';
import { createFakeModerationRepo } from './fakeModerationRepo';
import { createFakeMemberData } from './fakeMemberData';
import { withPoints } from './fakePoints';
import { createFakePushRepo } from './fakePushRepo';
import { createFakeQuizRepo } from './fakeQuizRepo';
import { createFakeCertificateRepo } from './fakeCertificateRepo';
import { createFakeSiteRepo } from './fakeSiteRepo';
import { createFakePeopleRepo, ensureNamed, joinOrganization, personIn, personOf } from './fakePeopleRepo';
import { capExpiry, createFakeClosingRepo, refuseNewcomer } from './fakeClosingRepo';
import { createFakeMailRepo } from './fakeMailRepo';
import { createFakeTeamRepo } from './fakeTeamRepo';
import { createFakePlatformPeopleRepo } from './fakePlatformPeopleRepo';
import { createFakeOrganizationsRepo } from './fakeOrganizations';
import { checkSlug, insertSpace } from './fakeSpaces';

export type FakeRepo = Repo & { db: Db };

export function createFakeRepo(db: Db): FakeRepo {
  let seq = 0;
  const id = (prefix: string): string => `${prefix}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

  // Rows sharing a parent with rowId (reorder scope).
  const siblingsOf: Record<Reorderable, (rowId: string) => Positioned[]> = {
    program_lessons: (rowId) => {
      const row = must(db.programLessons.find((p) => p.id === rowId), 'lesson');
      return db.programLessons.filter((p) => p.programId === row.programId);
    },
    lesson_steps: (rowId) => {
      const row = must(db.lessonSteps.find((p) => p.id === rowId), 'step');
      return db.lessonSteps.filter((p) => p.lessonId === row.lessonId);
    },
    parts: (rowId) => {
      const row = must(db.parts.find((p) => p.id === rowId), 'part');
      return db.parts.filter((p) => p.stepId === row.stepId);
    },
    channels: (rowId) => {
      const row = must(db.channels.find((c) => c.id === rowId), 'channel');
      return db.channels.filter((c) => c.accessGroupId === row.accessGroupId);
    },
  };

  const chat = createFakeChatRepo(db, id);
  const community = createFakeCommunityRepo(db, id);
  const events = createFakeEventsRepo(db, id);
  const hubContent = { ...community, ...events };
  const clubs = clubTriggers(db, id, hubContent);

  return withPoints(db, {
    db,
    ...createFakeSiteRepo(db, id),
    ...createFakeContentRepo(db, id),
    ...chat,
    ...createFakeCommerceRepo(db, id),
    ...createFakeCouponRepo(db, id),
    ...createFakeSubscriptionRepo(db, id),
    ...community,
    ...createFakeClubRepo(db, id, hubContent),
    ...createFakeCommunityFiles(db, id),
    ...events,
    ...createFakeCoachingRepo(db, id),
    ...createFakeModerationRepo(db, id),
    ...createFakePushRepo(db),
    ...createFakeQuizRepo(db, id),
    ...createFakeCertificateRepo(db, id),
    ...createFakeMemberData(db),
    ...createFakeTeamRepo(db),
    ...createFakeMailRepo(db),
    ...createFakeClosingRepo(db),
    ...createFakePlatformPeopleRepo(db, id),
    ...createFakePeopleRepo(db),
    ...createFakeOrganizationsRepo(db, id, { ...chat, ...community, addClubGroup: clubs.created }),

    spaceBySlug: async (slug) => db.spaces.find((s) => s.slug === slug) ?? null,
    spaceByHost: async (host) => {
      const domain = db.spaceDomains.find((d) => d.host === host.toLowerCase());
      return db.spaces.find((s) => s.id === domain?.spaceId) ?? null;
    },
    profile: async (pid) => db.profiles.find((p) => p.id === pid) ?? null,
    profilesByIds: async (ids) => db.profiles.filter((p) => ids.includes(p.id)),
    member: async (spaceId, profileId) =>
      db.members.find((m) => m.spaceId === spaceId && m.profileId === profileId) ?? null,
    members: async (spaceId) => db.members.filter((m) => m.spaceId === spaceId),
    spaceProfiles: async (spaceId) =>
      db.spaceProfiles
        .filter((sp) => sp.spaceId === spaceId)
        .flatMap((sp) => personIn(db, spaceId, sp.profileId) ?? [])
        .map(({ profileId, displayName, avatarPath, bio }) => ({ spaceId, profileId, displayName, avatarPath, bio })),
    personProfile: async (organizationId, profileId) => personOf(db, organizationId, profileId) ?? null,
    organizationsOf: async (profileId) => db.personProfiles.filter((p) => p.profileId === profileId).map((p) => p.organizationId),
    profileByEmail: async (email) => db.profiles.find((p) => p.email === email.toLowerCase()) ?? null,
    async createProfile(email) {
      const key = email.toLowerCase();
      if (db.profiles.some((p) => p.email === key)) throw new ConstraintError('email taken');
      const row: Profile = { id: id('user'), email: key, isPlatformAdmin: false };
      db.profiles.push(row);
      return row;
    },
    async ensureSpaceProfile(row) {
      ensureNamed(db, row.spaceId, row.profileId, row.displayName);
    },
    async savePersonProfile(row) {
      if (row.avatarPath && !isAvatarPath(row.avatarPath, row.profileId)) throw new ConstraintError(FILE_OUTSIDE_FOLDER);
      refuseNewcomer(db, row.organizationId, row.profileId);
      joinOrganization(db, row);
      Object.assign(personOf(db, row.organizationId, row.profileId)!, row);
      return { ...row };
    },

    spaces: async () => db.spaces.toSorted((a, b) => a.name.localeCompare(b.name)),
    async createSpace(input) {
      return insertSpace(db, id, input);
    },
    async updateSpace(spaceId, patch) {
      const row = must(db.spaces.find((s) => s.id === spaceId), 'space');
      Object.assign(row, Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)));
      return { ...row };
    },
    async addMember(row) {
      if (db.members.some((m) => m.spaceId === row.spaceId && m.profileId === row.profileId)) {
        throw new ConstraintError(ALREADY_MEMBER);
      }
      db.members.push({ ...row });
    },
    spaceDomains: async (spaceId) => db.spaceDomains.filter((d) => d.spaceId === spaceId),
    primaryDomains: async () => db.spaceDomains.filter((d) => d.isPrimary).map((d) => ({ ...d })),
    async addSpaceDomain(row) {
      const host = row.host.toLowerCase();
      if (db.spaceDomains.some((d) => d.host === host)) throw new ConstraintError(HOST_TAKEN);
      if (row.isPrimary && db.spaceDomains.some((d) => d.spaceId === row.spaceId && d.isPrimary)) {
        throw new ConstraintError(ONE_PRIMARY_DOMAIN);
      }
      db.spaceDomains.push({ ...row, host });
    },
    async removeSpaceDomain(host) {
      db.spaceDomains = db.spaceDomains.filter((d) => d.host !== host.toLowerCase());
    },
    async setPrimaryDomain(host) {
      const target = db.spaceDomains.find((d) => d.host === host.toLowerCase());
      if (!target) return false;
      db.spaceDomains = db.spaceDomains.map((d) =>
        d.spaceId === target.spaceId ? { ...d, isPrimary: d.host === target.host } : d,
      );
      return true;
    },

    branding: async (spaceId) => db.branding.find((b) => b.spaceId === spaceId) ?? null,
    async saveBranding(row) {
      must(db.spaces.find((s) => s.id === row.spaceId), 'space');
      for (const path of [row.logoPath, row.faviconPath]) {
        if (path && !isSiteImagePath(path, row.spaceId)) throw new ConstraintError(FILE_OUTSIDE_FOLDER);
      }
      if (!isLookId(row.look)) throw new ConstraintError('space_branding_look'); // SQL space_branding_look
      // SQL space_branding_header_display
      if (!(HEADER_DISPLAYS as readonly string[]).includes(row.headerDisplay)) throw new ConstraintError('space_branding_header_display');
      db.branding = [...db.branding.filter((b) => b.spaceId !== row.spaceId), row];
      return row;
    },

    products: async (spaceId) => byPosition(db.products.filter((p) => p.spaceId === spaceId)),
    product: async (pid) => db.products.find((p) => p.id === pid) ?? null,
    productBySlug: async (spaceId, slug) => db.products.find((p) => p.spaceId === spaceId && p.slug === slug) ?? null,

    async createProduct(input) {
      checkSlug(input.slug);
      if (db.products.some((p) => p.spaceId === input.spaceId && p.slug === input.slug)) {
        throw new ConstraintError(`slug taken: ${input.slug}`);
      }
      // SQL: products_one_community.
      if (input.kind === 'community' && db.products.some((p) => p.spaceId === input.spaceId && p.kind === 'community')) {
        throw new ConstraintError(ONE_COMMUNITY);
      }
      const row: Product = {
        ...input,
        id: id('prod'),
        subtitle: null,
        status: 'draft',
        themeOverride: null,
        certificates: false,
        coverPath: null, onFrontPage: true,
        position: nextPosition(db.products.filter((p) => p.spaceId === input.spaceId)),
      };
      db.products.push(row);
      // SQL: trigger on products insert.
      if (row.kind === 'community') await chat.createAccessGroup({ communityId: row.id, title: DEFAULT_GROUP_TITLE, isDefault: true });
      if (row.kind === 'club') await clubs.created(row);
      return row;
    },
    async updateProduct(pid, patch) {
      const row = must(db.products.find((p) => p.id === pid), 'product');
      if (patch.slug !== undefined && patch.slug !== row.slug) {
        checkSlug(patch.slug);
        if (db.products.some((p) => p.spaceId === row.spaceId && p.slug === patch.slug)) {
          throw new ConstraintError(`slug taken: ${patch.slug}`);
        }
      }
      if (patch.certificates && row.kind !== 'program') throw new ConstraintError(CERTIFICATES_PROGRAM_ONLY);
      // SQL: products_cover_path check.
      if (patch.coverPath && !isSiteImagePath(patch.coverPath, row.spaceId)) throw new ConstraintError(FILE_OUTSIDE_FOLDER);
      if (row.kind === 'club' && patch.title !== undefined) clubs.renamed(row.id, row.title, patch.title);
      return Object.assign(row, patch);
    },

    async move(table, rowId, direction: Direction) {
      const siblings = byPosition(siblingsOf[table](rowId));
      const at = siblings.findIndex((r) => r.id === rowId);
      const row = siblings[at];
      const other = siblings[direction === 'up' ? at - 1 : at + 1];
      if (!row || !other) return;
      [row.position, other.position] = [other.position, row.position];
    },

    activeGrant: async (productId, profileId, now) =>
      db.grants.find((g) => g.productId === productId && g.profileId === profileId && grantIsActive(g, now)) ?? null,
    async grants(spaceId, profileId, now) {
      const inSpace = new Set(db.products.filter((p) => p.spaceId === spaceId).map((p) => p.id));
      return db.grants.filter((g) => g.profileId === profileId && inSpace.has(g.productId) && grantIsActive(g, now));
    },
    grantsForProduct: async (productId) => db.grants.filter((g) => g.productId === productId),
    grantsForOrder: async (orderId) => db.grants.filter((g) => g.orderId === orderId),
    async createGrant(input) {
      const accessGroupId = input.accessGroupId ?? null;
      if (accessGroupId !== null && db.accessGroups.find((g) => g.id === accessGroupId)?.communityId !== input.productId) {
        throw new ConstraintError('access group must belong to the granted community');
      }
      const same = (g: Grant) =>
        g.productId === input.productId && g.profileId === input.profileId && g.accessGroupId === accessGroupId;
      if (db.grants.some((g) => same(g) && g.status === 'active')) throw new ConstraintError('active grant exists');
      const row: Grant = {
        ...input,
        accessGroupId,
        orderId: input.orderId ?? null,
        subscriptionId: input.subscriptionId ?? null,
        id: id('grant'),
        status: 'active',
        grantedAt: new Date(),
        expiresAt: capExpiry(db, input.productId, null),
      };
      db.grants.push(row);
      grantJoinsClub(db, row, false);
      return row;
    },
    grantsForSubscription: async (subscriptionId) => db.grants.filter((g) => g.subscriptionId === subscriptionId),
    async setGrantExpiry(gid, expiresAt) {
      const grant = must(db.grants.find((g) => g.id === gid), 'grant');
      const wasActive = grantIsActive(grant, new Date());
      grant.expiresAt = capExpiry(db, grant.productId, expiresAt);
      grantJoinsClub(db, grant, wasActive);
    },
    async revokeGrant(gid) {
      must(db.grants.find((g) => g.id === gid), 'grant').status = 'revoked';
    },

    async profilesInSpace(spaceId) {
      const productIds = new Set(db.products.filter((p) => p.spaceId === spaceId).map((p) => p.id));
      const ids = new Set([
        ...db.members.filter((m) => m.spaceId === spaceId).map((m) => m.profileId),
        ...db.grants.filter((g) => productIds.has(g.productId)).map((g) => g.profileId),
      ]);
      return db.profiles.filter((p) => ids.has(p.id));
    },
  });
}
