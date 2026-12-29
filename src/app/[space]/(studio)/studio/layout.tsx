// Studio shell (G0: Kajabi admin has its own layout): top bar with View site, bell and account
// menu but no site links, full-height side nav, no site footer. Guard: any studio section (G15). Each action
// re-checks; this guard is UX.
import { notFound, redirect } from 'next/navigation';
import { AppNav } from '@/components/AppNav/AppNav';
import { SectionLayout } from '@/components/SectionLayout/SectionLayout';
import { currentViewer } from '@/lib/auth/currentViewer';
import { siteViewers } from '@/lib/auth/siteViewers';
import { signInFor, studioHref } from '@/lib/routes';
import { SpaceTopBar } from '../../SpaceTopBar';
import { siteStudioNav } from './nav';

export default async function StudioLayout({ children, params }: LayoutProps<'/[space]/studio'>) {
  const viewer = await currentViewer((await params).space);
  if (!viewer) notFound();
  // Signed out (each domain has its own sign-in): sign in, then back to Studio.
  if (!viewer.profile) redirect(signInFor(studioHref));
  const nav = siteStudioNav(await siteViewers(viewer));
  if (nav.length === 0) notFound();
  return (
    <>
      <SpaceTopBar viewer={viewer} site={[]} studio />
      <SectionLayout edge label="Studio" nav={<AppNav label="Studio" items={nav.map(({ href, label, tabs }) => ({ href, label, pages: tabs.map((t) => t.href) }))} />}>
        <main>{children}</main>
      </SectionLayout>
    </>
  );
}
