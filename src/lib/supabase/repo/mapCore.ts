// Row (snake_case, ISO strings, jsonb) -> domain type (camelCase, Date). Core tables only.
// jsonb shapes are guarded by SQL checks (is_brand_colors), so the casts below trust the DB.
import type { FontId } from '@/lib/fonts/catalog';
import type {
  Grant,
  Member,
  PersonProfile,
  Product,
  Profile,
  Space,
  SpaceDomain,
  SpaceBranding,
  SpaceProfile,
} from '@/lib/data/types';
import type { LookId } from '@/tokens/looks';
import type { BrandColors } from '@/tokens/resolveBrand';
import { toDate, toDateOrNull, type Row } from './context';

export const toSpace = (r: Row<'spaces'>): Space => ({
  id: r.id,
  organizationId: r.organization_id,
  slug: r.slug,
  name: r.name,
  status: r.status as Space['status'],
  locale: r.locale,
  isTest: r.is_test,
  libraryOn: r.library_on,
  frontPageText: r.front_page_text,
});

export const toSpaceDomain = (r: Row<'space_domains'>): SpaceDomain => ({
  host: r.host,
  spaceId: r.space_id,
  isPrimary: r.is_primary,
});

export const toProfile = (r: Row<'profiles'>): Profile => ({
  id: r.id,
  email: r.email,
  isPlatformAdmin: r.is_platform_admin,
});

const toPerson = (r: Row<'person_profiles'>): Omit<PersonProfile, 'organizationId'> => ({
  profileId: r.profile_id,
  displayName: r.display_name,
  avatarPath: r.avatar_path,
  bio: r.bio,
});

export const toPersonProfile = (r: Row<'person_profiles'>): PersonProfile => ({ organizationId: r.organization_id, ...toPerson(r) });

export const toSpaceProfile = (r: { space_id: string; person_profiles: Row<'person_profiles'> }): SpaceProfile => ({
  spaceId: r.space_id,
  ...toPerson(r.person_profiles),
});

export const toMember = (r: Row<'space_members'>): Member => ({
  spaceId: r.space_id,
  profileId: r.profile_id,
  role: r.role as Member['role'],
});

export const toBranding = (r: Row<'space_branding'>): SpaceBranding => ({
  spaceId: r.space_id,
  look: r.look as LookId,
  colors: r.colors as BrandColors | null,
  fontHeading: r.font_heading as FontId | null,
  fontBody: r.font_body as FontId | null,
  logoPath: r.logo_path,
  faviconPath: r.favicon_path,
  headerDisplay: r.header_display as SpaceBranding['headerDisplay'],
});

export const toProduct = (r: Row<'products'>): Product => ({
  id: r.id,
  spaceId: r.space_id,
  kind: r.kind as Product['kind'],
  slug: r.slug,
  title: r.title,
  subtitle: r.subtitle,
  status: r.status as Product['status'],
  position: r.position,
  themeOverride: r.theme_override as BrandColors | null,
  certificates: r.certificates,
  coverPath: r.cover_path,
  onFrontPage: r.on_front_page,
});

export const toGrant = (r: Row<'grants'>): Grant => ({
  id: r.id,
  productId: r.product_id,
  profileId: r.profile_id,
  source: r.source as Grant['source'],
  status: r.status as Grant['status'],
  grantedAt: toDate(r.granted_at),
  expiresAt: toDateOrNull(r.expires_at),
  orderId: r.order_id,
  subscriptionId: r.subscription_id,
  accessGroupId: r.access_group_id,
});
