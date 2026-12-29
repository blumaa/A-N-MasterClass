// Public side of a space (site, account, sign in): site header + footer with site links
// and legal pages (G11, G25). A draft space shows only its name to visitors who cannot see it yet;
// its pages are gated in (site)/layout.tsx, login and claim stay open.
import { notFound } from 'next/navigation';
import { Container } from '@/components/ui/mds';
import { siteChrome } from '@/features/site/api/site';
import { SiteFooter } from '@/features/site/components/SiteFooter';
import { currentViewer } from '@/lib/auth/currentViewer';
import { siteViewer } from '@/lib/auth/siteViewers';
import { canSeeSpace } from '@/lib/auth/belongs';
import { getRepo } from '@/lib/data/getRepo';
import styles from './layout.module.css';
import { PlaceTrail } from './PlaceTrail';
import { SpaceTopBar } from '../SpaceTopBar';

export default async function PublicLayout({ children, params }: LayoutProps<'/[space]'>) {
  const viewer = await currentViewer((await params).space);
  if (!viewer) notFound();
  const repo = getRepo();
  const site = await siteViewer(viewer);
  const chrome = (await canSeeSpace(repo, site, new Date())) ? await siteChrome(repo, site.space.id) : null;
  return (
    <>
      <SpaceTopBar viewer={viewer} site={chrome ? chrome.header : null} />
      {chrome ? <PlaceTrail site={site.space.name} links={[...chrome.header, ...chrome.footer, ...chrome.legal]} /> : null}
      <div className={styles.page}>
        <Container width="wide">
          <main className={styles.main}>{children}</main>
        </Container>
      </div>
      {chrome ? <SiteFooter spaceName={site.space.name} links={chrome.footer} legal={chrome.legal} /> : null}
    </>
  );
}
