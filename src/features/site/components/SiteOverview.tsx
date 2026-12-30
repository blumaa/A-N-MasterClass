// Studio > Site: pages, blog posts, legal checklist (G25).
import { Badge, Field, Input, Text } from '@/components/ui/mds';
import { DialogButton } from '@/components/Dialog/DialogButton';
import { ListBrowser } from '@/components/ListBrowser/ListBrowser';
import type { Page, PageKind } from '@/lib/data/types';
import type { StudioSite } from '../api/site';
import { pageHref, studioPageHref } from '../paths';
import { LEGAL_LABELS, hasUnpublishedChanges } from '../rules';
import { SiteForm } from './SiteForm';

function Status({ page }: { page: Page }) {
  if (!page.published) return <Badge tone="warning">Draft</Badge>;
  return hasUnpublishedChanges(page) ? <Badge tone="warning">Unpublished changes</Badge> : <Badge tone="success">Published</Badge>;
}

function describe(page: Page): string {
  const flags = [page.isHome ? 'Home page' : null, page.legalKind ? LEGAL_LABELS[page.legalKind] : null].filter(Boolean);
  return [pageHref(page), ...flags].join(' · ');
}

const rowOf = (p: Page) => ({ href: studioPageHref(p.id), title: p.title, description: describe(p), trailing: <Status page={p} /> });

function NewPage({ kind }: { kind: PageKind }) {
  return (
    <DialogButton label={`New ${kind}`}>
      <SiteForm fields={{ op: 'createPage', kind }} submit={`Create ${kind}`}>
        <Field label="Title" hint="Starts as a draft. You add sections next.">
          <Input name="title" required />
        </Field>
      </SiteForm>
    </DialogButton>
  );
}

export function LegalGaps({ gaps }: { gaps: StudioSite['legalGaps'] }) {
  if (gaps.length === 0) return null;
  return (
    <Text role="alert" tone="danger">
      Missing published legal pages: {gaps.map((k) => LEGAL_LABELS[k]).join(', ')}. Create each page and pick its type under Page settings.
    </Text>
  );
}

export function SiteOverview({ site: { pages, posts } }: { site: Pick<StudioSite, 'pages' | 'posts'> }) {
  return (
    <ListBrowser
      label="Search your pages"
      sections={[
        {
          value: 'pages',
          label: 'Pages',
          action: <NewPage kind="page" />,
          rows: pages.map(rowOf),
          empty: { title: 'No pages yet', description: 'Start with a home page, then one about you.' },
        },
        {
          value: 'posts',
          label: 'Blog posts',
          action: <NewPage kind="post" />,
          rows: posts.map(rowOf),
          empty: { title: 'No posts yet', description: 'News, stories or tips. They show on your blog.' },
        },
      ]}
    />
  );
}
