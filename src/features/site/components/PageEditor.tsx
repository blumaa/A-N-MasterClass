// Studio > Space page > one page: state and publish on top, sections (draft), versions (G11).
import { ActionMenu, type ActionMenuItem } from '@/components/ActionMenu/ActionMenu';
import { DialogButton } from '@/components/Dialog/DialogButton';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { SubHead } from '@/components/SubHead/SubHead';
import { AppLink, ButtonLink } from '@/components/ui/links';
import { Badge, Checkbox, EmptyState, Field, Input, ListGroup, ListItem, Select, Stack, Textarea } from '@/components/ui/mds';
import { formatDate } from '@/lib/format/date';
import { LEGAL_KINDS, type Page, type PageVersion } from '@/lib/data/types';
import type { ImageUrls } from '@/lib/site/sectionImages';
import { SECTION_KINDS, SECTION_SPECS, type SectionChoices } from '@/lib/site/sections';
import { editSiteAction } from '../actions';
import { pageHref, studioPreviewHref } from '../paths';
import { LEGAL_LABELS, hasUnpublishedChanges } from '../rules';
import { SectionEditor } from './SectionEditor';
import { SiteForm } from './SiteForm';

type Props = { page: Page; versions: readonly PageVersion[]; choices: SectionChoices; images?: ImageUrls; /** Can visitors reach it once published? */ visible: boolean };

function Settings({ page }: { page: Page }) {
  return (
    <SiteForm fields={{ op: 'updatePage', pageId: page.id }} submit="Save settings">
      <Field label="Title">
        <Input name="title" defaultValue={page.title} required />
      </Field>
      <Field label="Address" hint="Lowercase letters, numbers and dashes.">
        <Input name="slug" defaultValue={page.slug} required />
      </Field>
      <Field label="Search title" hint="Shown in search results and link previews. Blank = page title.">
        <Input name="seoTitle" defaultValue={page.seoTitle ?? ''} />
      </Field>
      <Field label="Search description">
        <Textarea name="seoDescription" defaultValue={page.seoDescription ?? ''} rows={2} />
      </Field>
      {page.kind === 'page' ? (
        <>
          <Checkbox name="isHome" label="Use as home page" defaultChecked={page.isHome} />
          <Field label="Legal page" hint="Legal pages are linked in every footer.">
            <Select name="legalKind" defaultValue={page.legalKind ?? ''}>
              <option value="">Not a legal page</option>
              {LEGAL_KINDS.map((k) => (
                <option key={k} value={k}>
                  {LEGAL_LABELS[k]}
                </option>
              ))}
            </Select>
          </Field>
        </>
      ) : null}
    </SiteForm>
  );
}

/** Under the title: who sees it now. */
function reach(page: Page, visible: boolean) {
  if (page.published === null) return 'Only the team sees it until you publish.';
  if (!visible) return 'Your blog is off, so visitors do not see this post.';
  return (
    <AppLink href={pageHref(page)} variant="standalone">
      {`View live ${page.kind}`}
    </AppLink>
  );
}

function Header({ page, visible }: Pick<Props, 'page' | 'visible'>) {
  const { kind } = page;
  const live = page.published !== null;
  const changes = hasUnpublishedChanges(page);
  const ref = { pageId: page.id };
  const more: ActionMenuItem[] = [
    ...(live
      ? [{ label: 'Unpublish', fields: { op: 'unpublish', ...ref }, confirm: { title: `Unpublish this ${kind}?`, description: 'Visitors no longer see it. Your draft stays.', tone: 'warning' as const }, done: 'Unpublished' }]
      : []),
    { label: `Delete ${kind}`, fields: { op: 'deletePage', ...ref }, confirm: { title: `Delete this ${kind}?`, description: 'This cannot be undone.' } },
  ];
  return (
    <PageHeader
      level={2}
      title={page.title}
      badges={
        <>
          {live ? <Badge tone="success">Published</Badge> : <Badge tone="warning">Draft</Badge>}
          {live && changes ? <Badge tone="warning">Unpublished changes</Badge> : null}
        </>
      }
      description={reach(page, visible)}
      actions={
        <>
          {!live || changes ? (
            <SiteForm inline variant="primary" submit={live ? 'Publish changes' : 'Publish'} done="Published" fields={{ op: 'publish', ...ref }} />
          ) : null}
          <ButtonLink href={studioPreviewHref(page.id)} variant="secondary" size="sm">
            Preview draft
          </ButtonLink>
          <DialogButton label={kind === 'post' ? 'Post settings' : 'Page settings'} variant="secondary">
            <Settings page={page} />
          </DialogButton>
          <ActionMenu label={`More for ${page.title}`} action={editSiteAction} items={more} />
        </>
      }
    />
  );
}

function Sections({ page, choices, images }: Omit<Props, 'versions' | 'visible'>) {
  return (
    <Stack gap="base">
      <SubHead
        level={3}
        title="Sections"
        description="Shown from top to bottom. Changes stay in the draft until you publish."
        action={
          <ActionMenu
            label="Add section"
            text="Add section"
            action={editSiteAction}
            items={SECTION_KINDS.map((kind) => ({
              label: SECTION_SPECS[kind].label,
              fields: { op: 'addSection', pageId: page.id, kind },
              done: `${SECTION_SPECS[kind].label} added at the end`,
            }))}
          />
        }
      />
      {page.draft.length === 0 ? (
        <EmptyState title="No sections yet" description="Add a hero with a big title first, then text and pictures." />
      ) : (
        <ListGroup aria-label="Sections">
          {page.draft.map((section, i) => (
            <SectionEditor key={section.id} pageId={page.id} section={section} choices={choices} images={images} first={i === 0} last={i === page.draft.length - 1} />
          ))}
        </ListGroup>
      )}
    </Stack>
  );
}

function Versions({ page, versions }: { page: Page; versions: readonly PageVersion[] }) {
  if (versions.length === 0) return null;
  return (
    <Stack gap="base">
      <SubHead level={3} title="Published versions" description="Restore copies a version into the draft. Publish to make it live." />
      <ListGroup aria-label="Published versions">
        {versions.map((v) => (
          <ListItem
            key={v.id}
            title={formatDate(v.publishedAt)}
            description={`${v.sections.length} ${v.sections.length === 1 ? 'section' : 'sections'}`}
            actions={
              <SiteForm
                inline
                variant="ghost"
                submit="Restore"
                done="Copied into the draft"
                confirm={{ title: 'Restore this version?', description: 'It replaces the current draft.', tone: 'warning' }}
                fields={{ op: 'restoreVersion', pageId: page.id, versionId: v.id }}
              />
            }
          />
        ))}
      </ListGroup>
    </Stack>
  );
}

export function PageEditor({ page, versions, choices, images, visible }: Props) {
  return (
    <Stack gap="loose">
      <Header page={page} visible={visible} />
      <Sections page={page} choices={choices} images={images} />
      <Versions page={page} versions={versions} />
    </Stack>
  );
}
