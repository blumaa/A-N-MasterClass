'use server';
// Close an organization, try the rest again, delete it (G50). Platform admin checked here and in SQL.
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { finishClosing } from '@/app/platform/finishClosing';
import type { PlatformFormState } from '@/features/platform/actions';
import { runClosingCommand } from '@/features/platform/api/closing';
import { parseClosingCommand } from '@/features/platform/closingForms';
import { currentPlatformAdmin } from '@/lib/auth/currentViewer';
import { failureMessage } from '@/lib/data/commandResult';
import { getRepo } from '@/lib/data/getRepo';
import { platformOrganizationsHref } from '@/lib/platformPaths';
import { drainSoon } from '@/lib/storage/cleanup';

const FORBIDDEN = 'Only platform admins can do this.';

export async function closingAction(_prev: PlatformFormState, form: FormData): Promise<PlatformFormState> {
  const parsed = parseClosingCommand(form);
  if (!parsed.ok) return { message: parsed.message };
  if (!(await currentPlatformAdmin())) return { message: FORBIDDEN };
  const result = await runClosingCommand(getRepo(), parsed.command, finishClosing);
  if (!result.ok) return { message: failureMessage(result, FORBIDDEN) };
  // Before redirect: a list in a shared layout keeps its old rows otherwise.
  refresh();
  if (parsed.command.op === 'deleteOrganization') {
    drainSoon();
    redirect(platformOrganizationsHref);
  }
  return null;
}
