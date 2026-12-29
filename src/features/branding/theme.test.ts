import { describe, expect, it } from 'vitest';
import { BRAND_GRAPH } from '@/tokens/brandGraph.generated';
import { DEFAULT_BRAND } from '@/tokens/resolveBrand';
import { parseBrandColors, programCss, spaceCss } from './theme';

describe('parseBrandColors', () => {
  it('accepts a full set of #rrggbb values', () => {
    expect(parseBrandColors(DEFAULT_BRAND)).toEqual(DEFAULT_BRAND);
  });

  it('refuses missing keys, extra keys and non-hex values', () => {
    const { ink: _ink, ...missing } = DEFAULT_BRAND;
    expect(parseBrandColors(missing)).toBeNull();
    expect(parseBrandColors({ ...DEFAULT_BRAND, extra: '#000000' })).toBeNull();
    expect(parseBrandColors({ ...DEFAULT_BRAND, ink: 'red;}body{display:none' })).toBeNull();
    expect(parseBrandColors({ ...DEFAULT_BRAND, ink: '#fff' })).toBeNull();
    expect(parseBrandColors(null)).toBeNull();
    expect(parseBrandColors('x')).toBeNull();
  });
});

const PLAIN = { look: 'personal', colors: null, fontHeading: null, fontBody: null } as const;

describe('spaceCss', () => {
  it('writes look, corners and letters above brand.css, no brand inputs without own colours', () => {
    const css = spaceCss(PLAIN);
    expect(css.startsWith(':root:root{color-scheme:light;')).toBe(true);
    expect(css).toContain('--mds-radius-control:10px;');
    expect(css).toContain('--mds-font-display:var(--font-lora), serif;');
    expect(css).not.toContain('--brand-accent:');
  });

  it('sets the seven inputs when the space has its own colours', () => {
    const css = spaceCss({ ...PLAIN, colors: { ...DEFAULT_BRAND, accent: '#aa0000' } });
    expect(css).toContain('--brand-accent:#aa0000;');
    expect(css).toContain('--brand-ink:');
  });

  it("puts the space's own font over the look's", () => {
    const css = spaceCss({ ...PLAIN, fontHeading: 'fraunces' });
    expect(css).toContain('--mds-font-display:var(--font-fraunces), serif;');
    expect(css).toContain('--mds-font-body:var(--font-source-sans-3), sans-serif;');
  });

  it('turns the page dark for Stage', () => {
    const css = spaceCss({ ...PLAIN, look: 'stage' });
    expect(css).toContain('color-scheme:dark;');
    expect(css).toContain(`--mds-surface-page:${BRAND_GRAPH.dark['--mds-surface-page']};`);
  });

  it('refuses a value that is not a hex colour (no CSS injection)', () => {
    expect(() => spaceCss({ ...PLAIN, colors: { ...DEFAULT_BRAND, ink: '#000;}*{x:y' } })).toThrow();
  });
});

describe('programCss', () => {
  it('sets only the inputs, above the space', () => {
    const css = programCss(DEFAULT_BRAND);
    expect(css.startsWith(':root:root:root{--brand-')).toBe(true);
    expect(css).not.toContain('--look-');
  });

  it('is empty without own colours', () => {
    expect(programCss(null)).toBe('');
  });
});
