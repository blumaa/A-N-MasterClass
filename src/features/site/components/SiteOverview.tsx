// Studio > Site: pages, blog posts, legal checklist (G25).
import { Badge, Field, Input, Stack, Text } from '@/components/ui/mds';
import { DialogButton } from '@/components/Dialog/DialogButton';
import { OnOffSetting } from '@/components/OnOffSetting/OnOffSetting';
import { AppLink } from '@/components/ui/links';
import { ListBrowser } from '@/components/ListBrowser/ListBrowser';
import type { Page, PageKind } from '@/lib/data/types';
import { editSiteAction } from '../actions';
import type { BlogState, StudioSite } from '../api/site';
import { blogHref, pageHref, studioNavHref, studioPageHref } from '../paths';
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

/** What the blog switch means now, and the one link that helps next. */
function blogNote({ on, linked }: BlogState) {
  if (!on) return { description: 'Visitors cannot open your blog and see no links to it. Your posts are kept.' };
  if (linked) return { description: 'Visitors can read your published posts.', link: <AppLink href={blogHref}>View blog</AppLink> };
  return { description: 'Visitors can read your published posts, but your menu has no link to the blog.', link: <AppLink href={studioNavHref}>Add it to the menu</AppLink> };
}

const ShowBlog = ({ blog }: { blog: BlogState }) => (
  <OnOffSetting title="Show blog" on={blog.on} {...blogNote(blog)} action={editSiteAction} op="showBlog" />
);

export function SiteOverview({ site: { pages, posts, blog } }: { site: Pick<StudioSite, 'pages' | 'posts' | 'blog'> }) {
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
          action: (
            <Stack gap="loose">
              <NewPage kind="post" />
              <ShowBlog blog={blog} />
            </Stack>
          ),
          rows: posts.map(rowOf),
          empty: { title: 'No posts yet', description: 'News, stories or tips. They show on your blog.' },
        },
      ]}
    />
  );
}
