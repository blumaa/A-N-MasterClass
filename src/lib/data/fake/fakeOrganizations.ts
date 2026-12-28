// Organizations part of the fake repo (G45). Same rules as supabase/migrations/*_organizations.sql.
import { isHubSpace } from '@/config/platform';
import { ConstraintError, ORGANIZATION_STAYS, SPACE_NEEDS_ORGANIZATION } from '../errors';
import type { Repo } from '../repo';
import type { Product, Space } from '../types';
import type { Db } from './db';
import { refuseClosed } from './fakeClosingRepo';
import { DEFAULT_GROUP_TITLE } from './fakeChatRepo';
import { joinOrganization } from './fakePeopleRepo';
import { checkNewSlug } from './fakeSpaces';
import { must } from './rows';

type OrganizationsRepo = Pick<Repo, 'spaceById' | 'organizationSpaces' | 'createOrganization' | 'moveSpace'>;
type Deps = Pick<Repo, 'createAccessGroup' | 'createChannel'> & { addClubGroup(club: Product): Promise<void> };

export function createFakeOrganizationsRepo(db: Db, id: (prefix: string) => string, deps: Deps): OrganizationsRepo {
  /** SQL: triggers spaces_organization and spaces_moved. */
  async function moveSpace(spaceId: string, organizationId: string): Promise<void> {
    const space = must(db.spaces.find((s) => s.id === spaceId), 'space');
    const from = space.organizationId;
    if (from === organizationId) return;
    refuseClosed(db, from);
    refuseClosed(db, organizationId);
    if (isHubSpace(space)) throw new ConstraintError(ORGANIZATION_STAYS);
    if (!db.spaces.some((s) => s.id === organizationId && isHubSpace(s))) throw new ConstraintError(SPACE_NEEDS_ORGANIZATION);
    const people = new Set(db.spaceProfiles.filter((p) => p.spaceId === spaceId).map((p) => p.profileId));
    for (const p of db.personProfiles.filter((p) => p.organizationId === from && people.has(p.profileId))) {
      joinOrganization(db, { ...p, organizationId });
    }
    space.organizationId = organizationId;
    for (const p of db.products.filter((p) => p.spaceId === spaceId && p.kind === 'club')) await deps.addClubGroup(p);
  }

  return {
    spaceById: async (spaceId) => db.spaces.find((s) => s.id === spaceId) ?? null,
    organizationSpaces: async (organizationId) =>
      db.spaces
        .filter((s) => s.organizationId === organizationId && !isHubSpace(s))
        .toSorted((a, b) => a.name.localeCompare(b.name)),
    async createOrganization({ slug, name, firstSpaceId }) {
      checkNewSlug(db, slug);
      const organizationId = id('space');
      const hub: Space = { id: organizationId, organizationId, slug, name, status: 'live', locale: 'en', isTest: false, libraryOn: false, frontPageText: null };
      const community: Product = {
        id: id('prod'),
        spaceId: organizationId,
        kind: 'community',
        slug: 'community',
        title: name,
        subtitle: null,
        status: 'published',
        position: 0,
        themeOverride: null,
        certificates: false,
        coverPath: null, onFrontPage: true,
      };
      db.spaces.push(hub);
      db.products.push(community);
      const group = await deps.createAccessGroup({ communityId: community.id, title: DEFAULT_GROUP_TITLE, isDefault: true });
      await deps.createChannel({ communityId: community.id, accessGroupId: group.id, title: 'General', kind: 'feed', privacy: 'public', readOnly: false });
      if (firstSpaceId) await moveSpace(firstSpaceId, organizationId);
      return organizationId;
    },
    moveSpace,
  };
}
