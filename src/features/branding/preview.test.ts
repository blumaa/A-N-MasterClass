import { describe, expect, it } from 'vitest';
import { DEFAULT_BRAND } from '@/tokens/resolveBrand';
import { previewVars } from './preview';

describe('previewVars', () => {
  it('resolves every --mds-* alias for the given brand, as literal colours', () => {
    const vars = previewVars({ look: 'tiles', colors: { ...DEFAULT_BRAND, accent: '#a01010' }, fontHeading: null, fontBody: 'lora' });
    expect(vars['--mds-accent']).toBe('#a01010');
    expect(vars['--look-hero-bg']).not.toContain('var(');
    expect(vars['--mds-text-primary']).not.toContain('var(');
    expect(Object.keys(vars).some((k) => k.startsWith('--br'))).toBe(false);
    expect(Object.keys(vars).length).toBeGreaterThan(40);
  });

  it("carries the look's corners and letters, own font first", () => {
    const vars = previewVars({ look: 'tiles', colors: DEFAULT_BRAND, fontHeading: null, fontBody: 'lora' });
    expect(vars['--mds-radius-control']).toBe('26px');
    expect(vars['--mds-font-display']).toContain('--font-poppins');
    expect(vars['--mds-font-body']).toContain('--font-lora');
  });
});
