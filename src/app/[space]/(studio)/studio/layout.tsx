// Studio shell (G0: Kajabi admin has its own layout): top bar with View site, bell and account
// menu but no site links, full-height side nav, no site footer. Guard: any studio section (G15). Each action
// re-checks; this guard is UX.
import { notFound } from 'next/navigation';
import { AppNav } from '@/components/AppNav/AppNav';
import { SectionLayout } from '@/components/SectionLayout/SectionLayout';
import { currentViewer } from '@/lib/auth/currentViewer';
import { SpaceTopBar } from '../../SpaceTopBar';
import { studioNav } from './nav';

export default async function StudioLayout({ children, params }: LayoutProps<'/[space]/studio'>) {
  const viewer = await currentViewer((await params).space);
  const nav = studioNav(viewer?.role ?? null);
  if (!viewer || nav.length === 0) notFound();
  return (
    <>
      <SpaceTopBar viewer={viewer} site={[]} studio />
      <SectionLayout edge label="Studio" nav={<AppNav label="Studio" items={nav.map(({ href, label }) => ({ href, label }))} />}>
        <main>{children}</main>
      </SectionLayout>
    </>
  );
}
