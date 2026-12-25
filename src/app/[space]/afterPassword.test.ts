import { describe, expect, it } from 'vitest';
import { ROLES } from '@/lib/auth/capabilities';
import { afterPasswordHref } from './afterPassword';

describe('afterPasswordHref', () => {
  it('every team role: Studio', () => {
    for (const role of ROLES) expect(afterPasswordHref({ hub: false, role })).toBe('/studio');
  });

  it('member or buyer: Home', () => {
    expect(afterPasswordHref({ hub: false, role: null })).toBe('/open-community?next=%2Fhome');
  });

  it('Discover: Home, any role', () => {
    for (const role of [null, 'owner'] as const) expect(afterPasswordHref({ hub: true, role })).toBe('/home');
  });
});
