// Branding DAL. Reads are public (every visitor gets the space theme); writes check
// capability (G15), shape and the MDS contrast contract before touching the repo.
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import type { CommandResult } from '@/lib/data/commandResult';
import type { Repo } from '@/lib/data/repo';
import { HEADER_DISPLAYS, type HeaderDisplay, type SpaceBranding } from '@/lib/data/types';
import { isFontId } from '@/lib/fonts/catalog';
import { isSiteImagePath } from '@/lib/storage/siteImages';
import { DEFAULT_LOOK, isLookId, LOOKS, type LookId } from '@/tokens/looks';
import type { BrandColors } from '@/tokens/resolveBrand';
import { contrastFailures } from '../contrast';
import { failureColours } from '../labels';
import { parseBrandColors, type Theme } from '../theme';

const DEFAULTS: Theme = { look: DEFAULT_LOOK, colors: null, fontHeading: null, fontBody: null };

export async function spaceTheme(repo: Repo, spaceId: string): Promise<Theme> {
  const row = await repo.branding(spaceId);
  return row ? { look: row.look, colors: row.colors, fontHeading: row.fontHeading, fontBody: row.fontBody } : DEFAULTS;
}

export type BrandMarks = Pick<SpaceBranding, 'logoPath' | 'faviconPath' | 'headerDisplay'>;
const NO_MARKS: BrandMarks = { logoPath: null, faviconPath: null, headerDisplay: 'logo' };

/** Logo + favicon paths + header choice (public reads, like the theme). */
export async function spaceMarks(repo: Repo, spaceId: string): Promise<BrandMarks> {
  const row = await repo.branding(spaceId);
  return row ? { logoPath: row.logoPath, faviconPath: row.faviconPath, headerDisplay: row.headerDisplay } : NO_MARKS;
}

/** Override colours for a program route, looked up within the space (never across). */
export async function programTheme(repo: Repo, spaceId: string, slug: string): Promise<BrandColors | null> {
  const product = await repo.productBySlug(spaceId, slug);
  return product?.kind === 'program' ? product.themeOverride : null;
}

export async function studioBranding(repo: Repo, viewer: Viewer): Promise<Theme | null> {
  return viewerCan(viewer, 'branding.manage') ? spaceTheme(repo, viewer.space.id) : null;
}

export type BrandingInput = { look: unknown; colors: unknown; fontHeading: unknown; fontBody: unknown };

type Checked<T> = { ok: true; value: T } | { ok: false; error: 'invalid'; message: string };
const invalid = (message: string) => ({ ok: false as const, error: 'invalid' as const, message });

function checkColors(colors: unknown, look: LookId): Checked<BrandColors | null> {
  if (colors === null) return { ok: true, value: null };
  const parsed = parseBrandColors(colors);
  if (!parsed) return invalid('Every brand colour must be a #rrggbb value.');
  const failures = contrastFailures(parsed, look);
  if (failures.length) {
    return invalid(`Some text would be hard to read. Change ${failureColours(failures)}, or use readable colours.`);
  }
  return { ok: true, value: parsed };
}

/** First program whose own colours fail in this look (they sit on top of the space's). */
async function hardProgram(repo: Repo, spaceId: string, look: LookId): Promise<string | null> {
  const products = await repo.products(spaceId);
  return products.find((p) => p.themeOverride && contrastFailures(p.themeOverride, look).length)?.title ?? null;
}

const checkFont = (font: unknown) => font === null || isFontId(font);

export async function saveBranding(repo: Repo, viewer: Viewer, input: BrandingInput): Promise<CommandResult> {
  if (!viewerCan(viewer, 'branding.manage')) return { ok: false, error: 'forbidden' };
  if (!checkFont(input.fontHeading) || !checkFont(input.fontBody)) return invalid('Pick a font from the list.');
  if (!isLookId(input.look)) return invalid('Pick a look from the list.');
  const colors = checkColors(input.colors, input.look);
  if (!colors.ok) return colors;
  const hard = await hardProgram(repo, viewer.space.id, input.look);
  if (hard) {
    return invalid(`${hard} has its own colours, and they would be hard to read in ${LOOKS[input.look].label}. Change that program's colours first.`);
  }
  await repo.saveBranding({
    ...(await spaceMarks(repo, viewer.space.id)),
    spaceId: viewer.space.id,
    look: input.look,
    colors: colors.value,
    fontHeading: input.fontHeading as Theme['fontHeading'],
    fontBody: input.fontBody as Theme['fontBody'],
  });
  return { ok: true };
}

/** siteTitle undefined = form had no title field (viewer lacks settings.manage). */
export type BrandMarksInput = { logoPath: unknown; faviconPath: unknown; headerDisplay: unknown; siteTitle?: unknown };

export const SITE_TITLE_MAX = 80;

const checkMark = (path: unknown, spaceId: string) =>
  path === null || (typeof path === 'string' && isSiteImagePath(path, spaceId));
const isHeaderDisplay = (v: unknown): v is HeaderDisplay => (HEADER_DISPLAYS as readonly unknown[]).includes(v);

function checkTitle(title: unknown): Checked<string | null> {
  if (title === undefined) return { ok: true, value: null };
  const trimmed = typeof title === 'string' ? title.trim() : '';
  if (!trimmed) return invalid('Enter a site title.');
  if (trimmed.length > SITE_TITLE_MAX) return invalid(`Keep the site title under ${SITE_TITLE_MAX} characters.`);
  return { ok: true, value: trimmed };
}

/** Saves logo, favicon, header choice and site title (space name); colours and fonts stay. */
export async function saveBrandMarks(repo: Repo, viewer: Viewer, input: BrandMarksInput): Promise<CommandResult> {
  if (!viewerCan(viewer, 'branding.manage')) return { ok: false, error: 'forbidden' };
  if (input.siteTitle !== undefined && !viewerCan(viewer, 'settings.manage')) return { ok: false, error: 'forbidden' };
  const spaceId = viewer.space.id;
  if (!checkMark(input.logoPath, spaceId) || !checkMark(input.faviconPath, spaceId)) {
    return invalid('Upload the image again.');
  }
  if (!isHeaderDisplay(input.headerDisplay)) return invalid('Pick what the header shows.');
  const title = checkTitle(input.siteTitle);
  if (!title.ok) return title;
  if (title.value !== null && title.value !== viewer.space.name) await repo.updateSpace(spaceId, { name: title.value });
  await repo.saveBranding({
    ...(await spaceTheme(repo, spaceId)),
    spaceId,
    logoPath: input.logoPath as string | null,
    faviconPath: input.faviconPath as string | null,
    headerDisplay: input.headerDisplay,
  });
  return { ok: true };
}

export async function saveProgramTheme(
  repo: Repo,
  viewer: Viewer,
  productId: string,
  colors: unknown,
): Promise<CommandResult> {
  if (!viewerCan(viewer, 'products.edit')) return { ok: false, error: 'forbidden' };
  const product = await repo.product(productId);
  if (!product || product.spaceId !== viewer.space.id || product.kind !== 'program') {
    return { ok: false, error: 'not_found' };
  }
  const { look } = await spaceTheme(repo, viewer.space.id);
  const checked = checkColors(colors, look);
  if (!checked.ok) return checked;
  await repo.updateProduct(productId, { themeOverride: checked.value });
  return { ok: true };
}
