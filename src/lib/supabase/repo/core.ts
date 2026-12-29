// Supabase Repo: tenancy, branding, products, grants.
// Semantics mirror src/lib/data/fake/fakeRepo.ts; constraints come from the SQL schema.
import { ConstraintError } from '@/lib/data/errors';
import { grantIsActive } from '@/lib/data/grants';
import type { Repo } from '@/lib/data/repo';
import type { Profile } from '@/lib/data/types';
import { check, chunked, defined, everyRow, isoOrNull, nextPosition, unwrap, unwrapMaybe, type RepoCtx } from './context';
import {
  toBranding,
  toGrant,
  toMember,
  toProduct,
  toPersonProfile,
  toProfile,
  toSpace,
  toSpaceDomain,
  toSpaceProfile,
} from './mapCore';

export type CoreRepo = Pick<
  Repo,
  | 'spaceBySlug'
  | 'spaceById'
  | 'organizationSpaces'
  | 'moveSpace'
  | 'spaceByHost'
  | 'profile'
  | 'profilesByIds'
  | 'member'
  | 'members'
  | 'spaceProfiles'
  | 'personProfile'
  | 'organizationsOf'
  | 'profileByEmail'
  | 'createProfile'
  | 'ensureSpaceProfile'
  | 'savePersonProfile'
  | 'spaces'
  | 'createSpace'
  | 'updateSpace'
  | 'addMember'
  | 'spaceDomains'
  | 'primaryDomains'
  | 'addSpaceDomain'
  | 'removeSpaceDomain'
  | 'setPrimaryDomain'
  | 'branding'
  | 'saveBranding'
  | 'products'
  | 'product'
  | 'productBySlug'
  | 'createProduct'
  | 'updateProduct'
  | 'move'
  | 'activeGrant'
  | 'grants'
  | 'grantsForProduct'
  | 'grantsForOrder'
  | 'grantsForSubscription'
  | 'setGrantExpiry'
  | 'createGrant'
  | 'revokeGrant'
  | 'profilesInSpace'
>;

export function createCoreRepo({ db, admin }: RepoCtx): CoreRepo {
  async function profileById(id: string): Promise<Profile | null> {
    const row = unwrapMaybe(await (await db()).from('profiles').select('*').eq('id', id).maybeSingle());
    return row && toProfile(row);
  }

  return {
    // tenancy
    async spaceBySlug(slug) {
      const row = unwrapMaybe(await (await db()).from('spaces').select('*').eq('slug', slug).maybeSingle());
      return row && toSpace(row);
    },
    async spaceById(id) {
      const row = unwrapMaybe(await (await db()).from('spaces').select('*').eq('id', id).maybeSingle());
      return row && toSpace(row);
    },
    async organizationSpaces(organizationId) {
      const rows = unwrap(
        await (await db()).from('spaces').select('*').eq('organization_id', organizationId).neq('id', organizationId).order('name'),
      );
      return rows.map(toSpace);
    },
    async moveSpace(spaceId, organizationId) {
      check(await (await db()).from('spaces').update({ organization_id: organizationId }).eq('id', spaceId));
    },
    async spaceByHost(host) {
      const row = unwrapMaybe(
        await (await db())
          .from('space_domains')
          .select('spaces!inner(*)')
          .eq('host', host.toLowerCase())
          .maybeSingle(),
      );
      return row && toSpace(row.spaces);
    },
    profile: profileById,
    async profilesByIds(ids) {
      const rows: Profile[] = [];
      for (const chunk of chunked([...ids])) {
        rows.push(...unwrap(await (await db()).from('profiles').select('*').in('id', chunk)).map(toProfile));
      }
      return rows;
    },
    async member(spaceId, profileId) {
      const row = unwrapMaybe(
        await (await db())
          .from('space_members')
          .select('*')
          .eq('space_id', spaceId)
          .eq('profile_id', profileId)
          .maybeSingle(),
      );
      return row && toMember(row);
    },
    async members(spaceId) {
      return unwrap(await (await db()).from('space_members').select('*').eq('space_id', spaceId)).map(toMember);
    },
    async spaceProfiles(spaceId) {
      const supabase = await db();
      const rows = await everyRow((from, to) =>
        supabase.from('space_profiles').select('space_id, person_profiles(*)').eq('space_id', spaceId).order('profile_id').range(from, to),
      );
      return rows.map(toSpaceProfile);
    },
    async personProfile(organizationId, profileId) {
      const row = unwrapMaybe(
        await (await db()).from('person_profiles').select('*').eq('organization_id', organizationId).eq('profile_id', profileId).maybeSingle(),
      );
      return row && toPersonProfile(row);
    },
    async organizationsOf(profileId) {
      const rows = unwrap(await (await db()).from('person_profiles').select('organization_id').eq('profile_id', profileId));
      return rows.map((r) => r.organization_id);
    },
    async profileByEmail(email) {
      const row = unwrapMaybe(
        await (await db()).from('profiles').select('*').eq('email', email.toLowerCase()).maybeSingle(),
      );
      return row && toProfile(row);
    },
    // Auth admin API: the auth user is the account; handle_new_user() inserts the profile row.
    // No email is sent here (createUser never sends one); the claim link does that (G4).
    async createProfile(email) {
      const { data, error } = await admin().auth.admin.createUser({ email: email.toLowerCase(), email_confirm: true });
      if (error) {
        if (error.code === 'email_exists') throw new ConstraintError('email taken');
        throw error;
      }
      const row = unwrap(await admin().from('profiles').select('*').eq('id', data.user.id).single());
      return toProfile(row);
    },
    async ensureSpaceProfile(row) {
      const client = await db();
      const space = unwrap(await client.from('spaces').select('organization_id').eq('id', row.spaceId).single());
      // Person first: space_profiles needs them.
      check(
        await client
          .from('person_profiles')
          .upsert(
            { organization_id: space.organization_id, profile_id: row.profileId, display_name: row.displayName },
            { onConflict: 'organization_id,profile_id', ignoreDuplicates: true },
          ),
      );
      check(
        await client
          .from('space_profiles')
          .upsert(
            { space_id: row.spaceId, profile_id: row.profileId },
            { onConflict: 'space_id,profile_id', ignoreDuplicates: true },
          ),
      );
    },
    async savePersonProfile(row) {
      const saved = unwrap(
        await (await db())
          .from('person_profiles')
          .upsert(
            {
              organization_id: row.organizationId,
              profile_id: row.profileId,
              display_name: row.displayName,
              avatar_path: row.avatarPath,
              bio: row.bio,
            },
            { onConflict: 'organization_id,profile_id' },
          )
          .select('*')
          .single(),
      );
      return toPersonProfile(saved);
    },

    // platform admin (RLS: platform admin only for insert/delete + domains)
    async spaces() {
      return unwrap(await (await db()).from('spaces').select('*').order('name')).map(toSpace);
    },
    async createSpace(input) {
      const row = unwrap(
        await (await db())
          .from('spaces')
          .insert({ organization_id: input.organizationId, slug: input.slug, name: input.name, is_test: input.isTest })
          .select('*')
          .single(),
      );
      return toSpace(row);
    },
    async updateSpace(id, { libraryOn, frontPageText, ...patch }) {
      const row = unwrap(await (await db()).from('spaces').update(defined({ ...patch, library_on: libraryOn, front_page_text: frontPageText })).eq('id', id).select('*').single());
      return toSpace(row);
    },
    async addMember(row) {
      check(
        await (await db())
          .from('space_members')
          .insert({ space_id: row.spaceId, profile_id: row.profileId, role: row.role }),
      );
    },
    async spaceDomains(spaceId) {
      return unwrap(await (await db()).from('space_domains').select('*').eq('space_id', spaceId).order('host')).map(
        toSpaceDomain,
      );
    },
    async primaryDomains() {
      return unwrap(await (await db()).from('space_domains').select('*').eq('is_primary', true)).map(toSpaceDomain);
    },
    async addSpaceDomain(row) {
      check(
        await (await db())
          .from('space_domains')
          .insert({ host: row.host.toLowerCase(), space_id: row.spaceId, is_primary: row.isPrimary }),
      );
    },
    async removeSpaceDomain(host) {
      check(await (await db()).from('space_domains').delete().eq('host', host.toLowerCase()));
    },
    async setPrimaryDomain(host) {
      return unwrap(await (await db()).rpc('set_primary_domain', { target_host: host }));
    },

    // branding
    async branding(spaceId) {
      const row = unwrapMaybe(
        await (await db()).from('space_branding').select('*').eq('space_id', spaceId).maybeSingle(),
      );
      return row && toBranding(row);
    },
    async saveBranding(b) {
      const row = unwrap(
        await (await db())
          .from('space_branding')
          .upsert(
            {
              space_id: b.spaceId,
              look: b.look,
              colors: b.colors,
              font_heading: b.fontHeading,
              font_body: b.fontBody,
              logo_path: b.logoPath,
              favicon_path: b.faviconPath,
              header_display: b.headerDisplay,
            },
            { onConflict: 'space_id' },
          )
          .select('*')
          .single(),
      );
      return toBranding(row);
    },

    // products
    async products(spaceId) {
      return unwrap(
        await (await db()).from('products').select('*').eq('space_id', spaceId).order('position'),
      ).map(toProduct);
    },
    async product(id) {
      const row = unwrapMaybe(await (await db()).from('products').select('*').eq('id', id).maybeSingle());
      return row && toProduct(row);
    },
    async productBySlug(spaceId, slug) {
      const row = unwrapMaybe(
        await (await db()).from('products').select('*').eq('space_id', spaceId).eq('slug', slug).maybeSingle(),
      );
      return row && toProduct(row);
    },

    // programs row (program kind) and default access group (community kind) come from SQL triggers.
    async createProduct(input) {
      const c = await db();
      const position = await nextPosition(c, 'products', 'space_id', input.spaceId);
      const row = unwrap(
        await c
          .from('products')
          .insert({ space_id: input.spaceId, kind: input.kind, slug: input.slug, title: input.title, position })
          .select('*')
          .single(),
      );
      return toProduct(row);
    },
    async updateProduct(id, patch) {
      const row = unwrap(
        await (await db())
          .from('products')
          .update(
            defined({
              slug: patch.slug,
              title: patch.title,
              subtitle: patch.subtitle,
              status: patch.status,
              theme_override: patch.themeOverride,
              certificates: patch.certificates,
              cover_path: patch.coverPath,
              on_front_page: patch.onFrontPage,
            }),
          )
          .eq('id', id)
          .select('*')
          .single(),
      );
      return toProduct(row);
    },

    // Atomic swap in SQL (move_row, security invoker: RLS applies).
    async move(table, id, direction) {
      check(await (await db()).rpc('move_row', { target_table: table, target_id: id, direction }));
    },

    // access
    async activeGrant(productId, profileId, now) {
      const rows = unwrap(
        await (await db())
          .from('grants')
          .select('*')
          .eq('product_id', productId)
          .eq('profile_id', profileId)
          .eq('status', 'active'),
      ).map(toGrant);
      return rows.find((g) => grantIsActive(g, now)) ?? null;
    },
    async grants(spaceId, profileId, now) {
      const rows = unwrap(
        await (await db())
          .from('grants')
          .select('*, products!inner(space_id)')
          .eq('products.space_id', spaceId)
          .eq('profile_id', profileId)
          .eq('status', 'active'),
      ).map(toGrant);
      return rows.filter((g) => grantIsActive(g, now));
    },
    async grantsForProduct(productId) {
      const supabase = await db();
      return (await everyRow((from, to) => supabase.from('grants').select('*').eq('product_id', productId).order('id').range(from, to))).map(toGrant);
    },
    async grantsForOrder(orderId) {
      return unwrap(await (await db()).from('grants').select('*').eq('order_id', orderId)).map(toGrant);
    },
    async createGrant(input) {
      const row = unwrap(
        await (await db())
          .from('grants')
          .insert({
            product_id: input.productId,
            profile_id: input.profileId,
            source: input.source,
            order_id: input.orderId ?? null,
            access_group_id: input.accessGroupId ?? null,
            subscription_id: input.subscriptionId ?? null,
          })
          .select('*')
          .single(),
      );
      return toGrant(row);
    },
    async grantsForSubscription(subscriptionId) {
      return unwrap(await (await db()).from('grants').select('*').eq('subscription_id', subscriptionId)).map(toGrant);
    },
    async setGrantExpiry(id, expiresAt) {
      check(await (await db()).from('grants').update({ expires_at: isoOrNull(expiresAt) }).eq('id', id));
    },
    async revokeGrant(id) {
      check(await (await db()).from('grants').update({ status: 'revoked' }).eq('id', id));
    },

    // Staff + grant holders. Under a user session RLS narrows profiles to the caller's own row.
    async profilesInSpace(spaceId) {
      const c = await db();
      const [members, grants] = await Promise.all([
        c.from('space_members').select('profile_id').eq('space_id', spaceId),
        c.from('grants').select('profile_id, products!inner(space_id)').eq('products.space_id', spaceId),
      ]);
      const ids = [...new Set([...unwrap(members), ...unwrap(grants)].map((r) => r.profile_id))];
      if (ids.length === 0) return [];
      return unwrap(await c.from('profiles').select('*').in('id', ids)).map(toProfile);
    },
  };
}
