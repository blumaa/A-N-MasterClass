import { describe, expect, it } from 'vitest';
import { LOOK_IDS } from '@/tokens/looks';
import { DEFAULT_BRAND } from '@/tokens/resolveBrand';
import { contrastFailures, failingInputs, readableColors } from './contrast';

describe('contrastFailures (MDS contrast contract)', () => {
  it('passes the platform default brand', () => {
    expect(contrastFailures(DEFAULT_BRAND, 'personal')).toEqual([]);
  });

  it('reports pale ink on a pale page', () => {
    const failures = contrastFailures({ ...DEFAULT_BRAND, ink: '#cccccc' }, 'personal');
    expect(failures.some((f) => f.fg === '--mds-text-primary' && f.bg === '--mds-surface-page')).toBe(true);
    expect(failures[0]).toMatchObject({ look: 'personal', min: 4.5 });
    expect(failures[0]!.ratio).toBeLessThan(4.5);
  });

  it('reports a pale accent behind white accent text', () => {
    const failures = contrastFailures({ ...DEFAULT_BRAND, accent: '#ffe066' }, 'personal');
    expect(failures.some((f) => f.fg === '--mds-accent-contrast' && f.bg === '--mds-accent')).toBe(true);
  });
});

describe('every look', () => {
  const GREEN = { accent: '#2f6b4f', 'accent-soft': '#dcebe2', page: '#f6f3ee', card: '#ffffff', hairline: '#dedbd4', mid: '#86827a', ink: '#26302b' };
  const BLUE = { accent: '#24507a', 'accent-soft': '#dce8f3', page: '#f5f7fa', card: '#ffffff', hairline: '#d9dfe6', mid: '#77808a', ink: '#1d2733' };

  it.each(LOOK_IDS.flatMap((look) => Object.entries({ warm: DEFAULT_BRAND, GREEN, BLUE }).map(([name, colors]) => ({ look, name, colors }))))(
    '$look is readable with $name colours',
    ({ look, colors }) => {
      const failures = contrastFailures(colors, look).map((f) => `${f.fg} on ${f.bg}: ${f.ratio.toFixed(2)}`);
      expect(failures).toEqual([]);
    },
  );

  it('judges the same colours differently per look', () => {
    const pale = { ...DEFAULT_BRAND, accent: '#2a1a14' };
    expect(contrastFailures(pale, 'personal')).toEqual([]);
    expect(contrastFailures(pale, 'poster')).not.toEqual([]);
  });
});

describe('failingInputs (plain-language names for a failure)', () => {
  it('names the brand colours behind each failing pair, once each', () => {
    const inputs = failingInputs(contrastFailures({ ...DEFAULT_BRAND, ink: '#cccccc' }, 'personal'));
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
    expect(readableColors(DEFAULT_BRAND, 'personal')).toBe(DEFAULT_BRAND);
  });

  it('shifts only the changed colour, just enough to pass', () => {
    const fixed = readableColors({ ...DEFAULT_BRAND, ink: '#cccccc' }, 'personal', 'ink')!;
    expect(contrastFailures(fixed, 'personal')).toEqual([]);
    expect({ ...fixed, ink: DEFAULT_BRAND.ink }).toEqual(DEFAULT_BRAND);
    expect(fixed.ink).toMatch(/^#[0-9a-f]{6}$/);
    expect(fixed.ink).not.toBe('#000000');
  });

  it('fixes a pale accent without being told which colour changed', () => {
    const fixed = readableColors({ ...DEFAULT_BRAND, accent: '#ffe066' }, 'personal')!;
    expect(contrastFailures(fixed, 'personal')).toEqual([]);
    expect(fixed.page).toBe(DEFAULT_BRAND.page);
  });
});
