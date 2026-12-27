// Platform command result (G1): constraint errors become a user-facing invalid result.
import type { CommandFailure } from '@/lib/data/commandResult';
import { ConstraintError, HOST_TAKEN, ONE_PRIMARY_DOMAIN, SELF_ROLE, SLUG_RESERVED, SPACE_NEEDS_ADDRESS, SPACE_NEEDS_MAILBOX, SPACE_NOT_DRAFT_AGAIN } from '@/lib/data/errors';

/** slug: the space the command touched. claimToken: a fresh one-time sign-in link token (new space, owner or person link). */
export type PlatformResult = { ok: true; slug?: string; claimToken?: string } | CommandFailure;

export const NO_ADDRESS = 'This space has no web address yet. The platform team sets it up; then you can publish.';
export const NO_MAILBOX = 'Connect a mailbox first (Studio, Email). Then you can publish.';

const MESSAGES: Record<string, string> = {
  'slug taken': 'That address is already taken.',
  [SLUG_RESERVED]: 'That address is reserved.',
  [HOST_TAKEN]: 'That domain is already attached to a space.',
  [ONE_PRIMARY_DOMAIN]: 'This space already has a primary domain. Remove it first.',
  [SELF_ROLE]: 'You cannot change your own role.',
  [SPACE_NEEDS_ADDRESS]: NO_ADDRESS,
  [SPACE_NEEDS_MAILBOX]: NO_MAILBOX,
  [SPACE_NOT_DRAFT_AGAIN]: 'An opened space cannot go back to a draft. Hide it instead.',
};

/** Constraint errors become a user-facing invalid result; anything else propagates. */
export async function guarded(run: () => Promise<PlatformResult>): Promise<PlatformResult> {
  try {
    return await run();
  } catch (err) {
    if (err instanceof ConstraintError) return { ok: false, error: 'invalid', message: MESSAGES[err.message] ?? err.message };
    throw err;
  }
}
