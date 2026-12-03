// Platform admins DAL (G1): who runs the platform. The caller checks the platform admin flag;
// set_platform_admin checks it again and refuses self-removal, so one admin always stays.
import type { Repo } from '@/lib/data/repo';
import type { Profile } from '@/lib/data/types';
import type { AdminCommand } from '../forms';
import { guarded, type PlatformResult } from './result';

export const NO_ACCOUNT = 'No account with that email. They need to sign up on a site first.';

export const platformAdmins = (repo: Repo): Promise<Profile[]> => repo.platformAdmins();

/** actorId: the signed-in platform admin (the live DB reads auth.uid()). */
export function runAdminCommand(repo: Repo, command: AdminCommand, actorId: string): Promise<PlatformResult> {
  return guarded(async () => {
    const id = await repo.setPlatformAdmin({ email: command.email, on: command.op === 'addAdmin', actorId });
    return id ? { ok: true } : { ok: false, error: 'invalid', message: NO_ACCOUNT };
  });
}
