import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer, type Viewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { DEFAULT_BRAND } from '@/tokens/resolveBrand';
import {
  programTheme,
  saveBranding,
  saveBrandMarks,
  saveProgramTheme,
  spaceMarks,
  spaceTheme,
  studioBranding,
} from './branding';

const NOW = new Date('2026-11-10T12:00:00Z');
let repo: FakeRepo;

beforeEach(() => {
  repo = createFakeRepo(seedDb(NOW));
});

const as = async (profileId: string | null, space = 'alexander'): Promise<Viewer> =>
  (await resolveViewer(repo, space, profileId))!;

const PALE_INK = { ...DEFAULT_BRAND, ink: '#cccccc' };
const RED = { ...DEFAULT_BRAND, accent: '#a01010' };

describe('spaceTheme (public read)', () => {
  it('is all defaults with no row', async () => {
    expect(await spaceTheme(repo, SEED_IDS.alexander)).toEqual({ look: 'personal', colors: null, fontHeading: null, fontBody: null });
  });
});

describe('studioBranding', () => {
  it('is for branding.manage only (owner, admin)', async () => {
    expect(await studioBranding(repo, await as(SEED_IDS.alexanderOwner))).not.toBeNull();
    expect(await studioBranding(repo, await as(SEED_IDS.assistant))).toBeNull();
    expect(await studioBranding(repo, await as(SEED_IDS.student))).toBeNull();
  });
});

describe('saveBranding', () => {
  it('saves valid colours + fonts for an owner', async () => {
    const r = await saveBranding(repo, await as(SEED_IDS.alexanderOwner), { look: 'personal', colors: RED, fontHeading: 'lora', fontBody: null });
    expect(r).toEqual({ ok: true });
    expect(await spaceTheme(repo, SEED_IDS.alexander)).toEqual({ look: 'personal', colors: RED, fontHeading: 'lora', fontBody: null });
    // Other space untouched.
    expect((await spaceTheme(repo, SEED_IDS.natasha)).fontHeading).toBe('playfair-display');
  });

  it('forbids staff without branding.manage', async () => {
    const r = await saveBranding(repo, await as(SEED_IDS.assistant), { look: 'personal', colors: RED, fontHeading: null, fontBody: null });
    expect(r).toEqual({ ok: false, error: 'forbidden' });
  });

  it('refuses a brand that fails the contrast contract', async () => {
    const r = await saveBranding(repo, await as(SEED_IDS.alexanderOwner), { look: 'personal', colors: PALE_INK, fontHeading: null, fontBody: null });
    expect(r).toMatchObject({ ok: false, error: 'invalid' });
    expect(await repo.branding(SEED_IDS.alexander)).toBeNull();
  });

  it('refuses unknown fonts and non-hex colours', async () => {
    const owner = await as(SEED_IDS.alexanderOwner);
    expect(await saveBranding(repo, owner, { look: 'personal', colors: null, fontHeading: 'Comic Sans', fontBody: null })).toMatchObject({
      error: 'invalid',
    });
    expect(
      await saveBranding(repo, owner, { look: 'personal', colors: { ...DEFAULT_BRAND, ink: 'red' }, fontHeading: null, fontBody: null }),
    ).toMatchObject({ error: 'invalid' });
  });
});

describe('saveBranding: look', () => {
  const OWN = { colors: null, fontHeading: null, fontBody: null };

  it('saves the look', async () => {
    const owner = await as(SEED_IDS.alexanderOwner);
    expect(await saveBranding(repo, owner, { ...OWN, look: 'stage' })).toEqual({ ok: true });
    expect((await spaceTheme(repo, SEED_IDS.alexander)).look).toBe('stage');
  });

  it('refuses a look that is not in the list', async () => {
    const owner = await as(SEED_IDS.alexanderOwner);
    expect(await saveBranding(repo, owner, { ...OWN, look: 'neon' })).toMatchObject({ ok: false, message: 'Pick a look from the list.' });
  });

  it('refuses a look in which own program colours are hard to read, and names the program', async () => {
    const owner = await as(SEED_IDS.alexanderOwner);
    const { title } = (await repo.product(SEED_IDS.program))!;
    await repo.updateProduct(SEED_IDS.program, { themeOverride: { ...DEFAULT_BRAND, accent: '#2a1a14' } });
    expect(await saveBranding(repo, owner, { ...OWN, look: 'poster' })).toMatchObject({ ok: false, message: expect.stringContaining(title) });
    expect(await saveBranding(repo, owner, { ...OWN, look: 'personal' })).toEqual({ ok: true });
  });
});

describe('program theme override', () => {
  it('saves for products.edit, layered on the space fonts', async () => {
    const assistant = await as(SEED_IDS.assistant);
    expect(await saveProgramTheme(repo, assistant, SEED_IDS.program, RED)).toEqual({ ok: true });
    expect(await programTheme(repo, SEED_IDS.alexander, 'shibari-101')).toEqual(RED);
    expect(await programTheme(repo, SEED_IDS.natasha, 'shibari-101')).toBeNull();
    expect(await saveProgramTheme(repo, assistant, SEED_IDS.program, null)).toEqual({ ok: true });
    expect(await programTheme(repo, SEED_IDS.alexander, 'shibari-101')).toBeNull();
  });

  it('refuses another space’s program, students and failing contrast', async () => {
    expect(await saveProgramTheme(repo, await as(SEED_IDS.natashaOwner, 'natasha'), SEED_IDS.program, RED)).toEqual({
      ok: false,
      error: 'not_found',
    });
    expect(await saveProgramTheme(repo, await as(SEED_IDS.student), SEED_IDS.program, RED)).toEqual({
      ok: false,
      error: 'forbidden',
    });
    expect(await saveProgramTheme(repo, await as(SEED_IDS.alexanderOwner), SEED_IDS.program, PALE_INK)).toMatchObject({
      error: 'invalid',
    });
  });
});

describe('brand marks (logo + favicon)', () => {
  const LOGO = `${SEED_IDS.alexander}/site/a-logo.png`;
  const ICON = `${SEED_IDS.alexander}/site/b-icon.png`;

  it('are empty with no row', async () => {
    expect(await spaceMarks(repo, SEED_IDS.alexander)).toEqual({ logoPath: null, faviconPath: null, headerDisplay: 'logo' });
  });

  it('save for branding.manage and keep colours + fonts', async () => {
    const owner = await as(SEED_IDS.alexanderOwner);
    await saveBranding(repo, owner, { look: 'personal', colors: RED, fontHeading: 'lora', fontBody: null });
    expect(await saveBrandMarks(repo, owner, { logoPath: LOGO, faviconPath: ICON, headerDisplay: 'logo' })).toEqual({ ok: true });
    expect(await spaceMarks(repo, SEED_IDS.alexander)).toEqual({ logoPath: LOGO, faviconPath: ICON, headerDisplay: 'logo' });
    expect(await spaceTheme(repo, SEED_IDS.alexander)).toEqual({ look: 'personal', colors: RED, fontHeading: 'lora', fontBody: null });
  });

  it('survive a later colour save', async () => {
    const owner = await as(SEED_IDS.alexanderOwner);
    await saveBrandMarks(repo, owner, { logoPath: LOGO, faviconPath: null, headerDisplay: 'both' });
    await saveBranding(repo, owner, { look: 'personal', colors: RED, fontHeading: null, fontBody: null });
    expect(await spaceMarks(repo, SEED_IDS.alexander)).toEqual({ logoPath: LOGO, faviconPath: null, headerDisplay: 'both' });
  });

  it('forbid staff without branding.manage', async () => {
    const r = await saveBrandMarks(repo, await as(SEED_IDS.assistant), { logoPath: LOGO, faviconPath: null, headerDisplay: 'logo' });
    expect(r).toEqual({ ok: false, error: 'forbidden' });
  });

  it('save the site title (space name) and the header choice', async () => {
    const owner = await as(SEED_IDS.alexanderOwner);
    const r = await saveBrandMarks(repo, owner, { logoPath: LOGO, faviconPath: null, headerDisplay: 'both', siteTitle: '  Fiddle School ' });
    expect(r).toEqual({ ok: true });
    expect((await repo.spaceBySlug('alexander'))!.name).toBe('Fiddle School');
    expect((await spaceMarks(repo, SEED_IDS.alexander)).headerDisplay).toBe('both');
  });

  it('refuse a blank title or an unknown header choice', async () => {
    const owner = await as(SEED_IDS.alexanderOwner);
    const base = { logoPath: null, faviconPath: null, headerDisplay: 'logo' };
    expect(await saveBrandMarks(repo, owner, { ...base, siteTitle: '   ' })).toMatchObject({ error: 'invalid' });
    expect(await saveBrandMarks(repo, owner, { ...base, siteTitle: 'x'.repeat(81) })).toMatchObject({ error: 'invalid' });
    expect(await saveBrandMarks(repo, owner, { ...base, headerDisplay: 'banner' })).toMatchObject({ error: 'invalid' });
    expect(await repo.branding(SEED_IDS.alexander)).toBeNull();
  });

  it('refuse a path outside the space site folder', async () => {
    const owner = await as(SEED_IDS.alexanderOwner);
    const other = `${SEED_IDS.natasha}/site/a-logo.png`;
    expect(await saveBrandMarks(repo, owner, { logoPath: other, faviconPath: null, headerDisplay: 'logo' })).toMatchObject({ error: 'invalid' });
    expect(await saveBrandMarks(repo, owner, { logoPath: null, faviconPath: 7, headerDisplay: 'logo' })).toMatchObject({ error: 'invalid' });
    expect(await repo.branding(SEED_IDS.alexander)).toBeNull();
  });
});
