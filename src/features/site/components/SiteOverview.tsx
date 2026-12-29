// Studio > Site: pages, blog posts, legal checklist (G25).
import { Badge, EmptyState, Field, Input, ListGroup, Stack, Text } from '@/components/ui/mds';
import { DialogButton } from '@/components/Dialog/DialogButton';
import { SubHead } from '@/components/SubHead/SubHead';
import { LinkRow } from '@/components/ui/links';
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

function PageGroup({ title, pages, kind, empty, hint }: { title: string; pages: Page[]; kind: PageKind; empty: string; hint: string }) {
  return (
    <Stack gap="base">
      <SubHead
        title={title}
        action={
          <DialogButton label={`New ${kind}`}>
            <SiteForm fields={{ op: 'createPage', kind }} submit={`Create ${kind}`}>
              <Field label="Title" hint="Starts as a draft. You add sections next.">
                <Input name="title" required />
              </Field>
            </SiteForm>
          </DialogButton>
        }
      />
      {pages.length === 0 ? (
        <EmptyState title={empty} description={hint} />
      ) : (
        <ListGroup aria-label={title}>
          {pages.map((p) => (
            <LinkRow key={p.id} href={studioPageHref(p.id)} title={p.title} description={describe(p)} trailing={<Status page={p} />} />
          ))}
        </ListGroup>
      )}
    </Stack>
  );
}

export function SiteOverview({ site }: { site: StudioSite }) {
  return (
    <Stack gap="loose">
      {site.legalGaps.length > 0 ? (
        <Text role="alert" tone="danger">
          Missing published legal pages: {site.legalGaps.map((k) => LEGAL_LABELS[k]).join(', ')}. Create each page and pick its type under
          Page settings.
        </Text>
      ) : null}
      <PageGroup title="Pages" kind="page" pages={site.pages} empty="No pages yet" hint="Start with a home page, then one about you." />
      <PageGroup title="Blog posts" kind="post" pages={site.posts} empty="No posts yet" hint="News, stories or tips. They show on your blog." />
    </Stack>
  );
}
