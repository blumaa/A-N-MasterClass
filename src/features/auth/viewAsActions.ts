'use server';
// Super admin "View as member" switch (G30). Switching on opens the site home: Studio is closed
// to members.
import { redirect } from 'next/navigation';
import { currentViewAs, setViewAsMember } from '@/lib/auth/viewAs';

export async function viewAsMemberAction(form: FormData): Promise<void> {
  if (!(await currentViewAs())) return; // Super admins only; nobody else sees the switch.
  const on = form.get('on') === '1';
  await setViewAsMember(on);
  if (on) redirect('/');
}
