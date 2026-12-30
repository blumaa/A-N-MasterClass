// Studio > Space page > Pages: pages and blog posts on the left, the open one on the right (G61). The preview is a full page.
import { notFound } from 'next/navigation';
import { ListArea } from '@/components/ListDetail/ListArea';
import { Stack } from '@/components/ui/mds';
import { studioSite } from '@/features/site/api/site';
import { LegalGaps, SiteOverview } from '@/features/site/components/SiteOverview';
import { studioPagesHref, studioSiteHref } from '@/features/site/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { SectionHead } from '../../SectionHead';

export default async function StudioSiteLayout({ params, children }: LayoutProps<'/[space]/studio/site'>) {
  const viewer = await currentViewer((await params).space);
  const site = viewer ? await studioSite(getRepo(), viewer) : null;
  if (!viewer || !site) notFound();
  return (
    <ListArea
      head={
        <Stack gap="base">
          <SectionHead section="Space page" viewer={viewer} />
          <LegalGaps gaps={site.legalGaps} />
        </Stack>
      }
      label="Open page"
      back={{ href: studioSiteHref, name: 'Pages and posts' }}
      itemsUnder={studioPagesHref}
      empty={site.pages.length + site.posts.length === 0}
      list={<SiteOverview site={site} />}
    >
      {children}
    </ListArea>
  );
}
