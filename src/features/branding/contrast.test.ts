import { describe, expect, it } from 'vitest';
import { DEFAULT_BRAND } from '@/tokens/resolveBrand';
import { contrastFailures, failingInputs, readableColors } from './contrast';

describe('contrastFailures (MDS contrast contract)', () => {
  it('passes the platform default brand', () => {
    expect(contrastFailures(DEFAULT_BRAND)).toEqual([]);
  });

  it('reports pale ink on a pale page', () => {
    const failures = contrastFailures({ ...DEFAULT_BRAND, ink: '#cccccc' });
    expect(failures.some((f) => f.fg === '--mds-text-primary' && f.bg === '--mds-surface-page')).toBe(true);
    expect(failures[0]).toMatchObject({ scheme: 'light', min: 4.5 });
    expect(failures[0]!.ratio).toBeLessThan(4.5);
  });

  it('reports a pale accent behind white accent text', () => {
    const failures = contrastFailures({ ...DEFAULT_BRAND, accent: '#ffe066' });
    expect(failures.some((f) => f.fg === '--mds-accent-contrast' && f.bg === '--mds-accent')).toBe(true);
  });
});

describe('failingInputs (plain-language names for a failure)', () => {
  it('names the brand colours behind each failing pair, once each', () => {
    const inputs = failingInputs(contrastFailures({ ...DEFAULT_BRAND, ink: '#cccccc' }));
    expect(inputs).toContain('ink');
    expect(inputs).toContain('page');
    expect(new Set(inputs).size).toBe(inputs.length);
  });

  it('is empty when nothing fails', () => {
    expect(failingInputs([])).toEqual([]);
  });
});

describe('readableColors (auto-fix)', () => {
  it('returns the colours unchanged when they already pass', () => {
    expect(readableColors(DEFAULT_BRAND)).toBe(DEFAULT_BRAND);
  });

  it('shifts only the changed colour, just enough to pass', () => {
    const fixed = readableColors({ ...DEFAULT_BRAND, ink: '#cccccc' }, 'ink')!;
    expect(contrastFailures(fixed)).toEqual([]);
    expect({ ...fixed, ink: DEFAULT_BRAND.ink }).toEqual(DEFAULT_BRAND);
    expect(fixed.ink).toMatch(/^#[0-9a-f]{6}$/);
    expect(fixed.ink).not.toBe('#000000');
  });

  it('fixes a pale accent without being told which colour changed', () => {
    const fixed = readableColors({ ...DEFAULT_BRAND, accent: '#ffe066' })!;
    expect(contrastFailures(fixed)).toEqual([]);
    expect(fixed.page).toBe(DEFAULT_BRAND.page);
  });
});
