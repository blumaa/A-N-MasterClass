'use server';
// Staff preview switch (G38). Switching on opens the site home: Studio is closed to members.
import { redirect } from 'next/navigation';
import { setViewAs } from '@/lib/auth/viewAs';
import { parseViewAs } from '@/lib/auth/viewAsMode';

export async function viewAsAction(form: FormData): Promise<void> {
  const mode = parseViewAs(form.get('mode'));
  await setViewAs(mode);
  if (mode) redirect('/');
}
