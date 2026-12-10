// Where a platform person or space owner stands (G1): signed in at least once, invited with a working
// sign-in link, or never signed in with no working link (the admin copies a new one).
import type { AccountState } from '@/lib/data/types';
import { formatDate } from '@/lib/format/date';

export type AccountStatus =
  | { kind: 'active'; lastSignInAt: Date }
  | { kind: 'invited'; linkExpiresAt: Date }
  | { kind: 'needs_link' };

export function accountStatus(state: AccountState | undefined, now: Date): AccountStatus {
  if (state?.lastSignInAt) return { kind: 'active', lastSignInAt: state.lastSignInAt };
  if (state?.linkExpiresAt && state.linkExpiresAt > now) return { kind: 'invited', linkExpiresAt: state.linkExpiresAt };
  return { kind: 'needs_link' };
}

const LABELS: Record<AccountStatus['kind'], string> = {
  active: 'Active',
  invited: 'Invited',
  needs_link: 'Not signed in yet',
};

export const accountStatusLabel = (s: AccountStatus): string => LABELS[s.kind];

const TONES = { active: 'success', invited: 'warning', needs_link: 'danger' } as const;

export const accountStatusTone = (s: AccountStatus): (typeof TONES)[AccountStatus['kind']] => TONES[s.kind];

/** One line for a detail page: what happened and what the admin can do. */
export function accountStatusDetail(s: AccountStatus): string {
  switch (s.kind) {
    case 'active':
      return `Last signed in ${formatDate(s.lastSignInAt)}`;
    case 'invited':
      return `Has not signed in yet. Their link works until ${formatDate(s.linkExpiresAt)}.`;
    case 'needs_link':
      return 'Has not signed in yet and has no working link. Copy a new sign-in link and send it.';
  }
}
