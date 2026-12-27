// Role -> capability matrix (G15). SSOT: SQL seed in supabase/migrations must match (capabilities.sql.test.ts).
// owner = "Admin" on screen: the one admin role (G47).
// shared = never stored: what an admin of any space in the organization has on the hub (G48).
export const ROLES = ['owner', 'shared', 'assistant', 'support'] as const;
export type Role = (typeof ROLES)[number];
/** Roles a person holds in a space; the Team page hands them out. */
export const STAFF_ROLES = ['owner', 'assistant', 'support'] as const satisfies readonly Role[];
export type StaffRole = (typeof STAFF_ROLES)[number];

export const CAPABILITIES = [
  'products.edit',
  'site.edit',
  'branding.manage',
  'offers.manage',
  'customers.manage',
  'community.edit',
  'community.moderate',
  'comments.moderate',
  'analytics.view',
  'settings.manage',
  'staff.manage',
  'payments.manage',
  'api_keys.manage',
] as const;
export type Capability = (typeof CAPABILITIES)[number];

export const MATRIX: Readonly<Record<Role, readonly Capability[]>> = {
  owner: CAPABILITIES,
  shared: ['site.edit', 'branding.manage', 'community.edit', 'community.moderate', 'comments.moderate', 'settings.manage'],
  assistant: ['products.edit', 'site.edit', 'community.edit', 'community.moderate', 'comments.moderate'],
  support: ['customers.manage', 'comments.moderate'],
};

export function capabilitiesOf(role: Role): Capability[] {
  return CAPABILITIES.filter((cap) => MATRIX[role].includes(cap));
}

export function can(role: Role, cap: Capability): boolean {
  return MATRIX[role].includes(cap);
}

/** Roles that reach every community without a per-community tick (G15). Mirrored in SQL reaches_community(). */
export const ALWAYS_REACH: readonly Role[] = ['owner'];
