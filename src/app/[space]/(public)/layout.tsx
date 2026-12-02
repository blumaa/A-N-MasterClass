// Public side of a space (site, library, account, sign in): site header + footer with site links
// and legal pages (G11, G25). A draft space shows only its name to visitors who cannot see it yet;
// its pages are gated in (site)/layout.tsx, login and claim stay open.
import { notFound } from 'next/navigation';
import { Container } from '@/components/ui/mds';
import { siteChrome } from '@/features/site/api/site';
import { SiteFooter } from '@/features/site/components/SiteFooter';
import { currentViewer } from '@/lib/auth/currentViewer';
import { canSeeSpace } from '@/lib/auth/viewer';
import { getRepo } from '@/lib/data/getRepo';
import styles from './layout.module.css';
import { SpaceTopBar } from '../SpaceTopBar';

export default async function PublicLayout({ children, params }: LayoutProps<'/[space]'>) {
  const viewer = await currentViewer((await params).space);
  if (!viewer) notFound();
  const chrome = canSeeSpace(viewer) ? await siteChrome(getRepo(), viewer.space.id) : null;
  return (
    <>
      <SpaceTopBar viewer={viewer} site={chrome ? chrome.header : null} />
      <div className={styles.page}>
        <Container width="wide">
          <main className={styles.main}>{children}</main>
        </Container>
      </div>
      {chrome ? <SiteFooter spaceName={viewer.space.name} links={chrome.footer} legal={chrome.legal} /> : null}
    </>
  );
}
