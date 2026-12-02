// Settings pages are the signed-in member's own: 404 off-space, sign in for visitors.
import { notFound, redirect } from 'next/navigation';
import { currentViewer } from '@/lib/auth/currentViewer';
import type { Viewer } from '@/lib/auth/viewer';
import { signInHref } from '@/lib/routes';

export type Member = Extract<Viewer, { profile: object }>;

export async function memberViewer(space: string): Promise<Member> {
  const viewer = await currentViewer(space);
  if (!viewer) notFound();
  if (!viewer.profile) redirect(signInHref);
  return viewer;
}
