// One row of the Content library: what it is, play or look at it right here, open to edit.
import { ActionMenu, type ActionMenuItem } from '@/components/ActionMenu/ActionMenu';
import { DialogButton } from '@/components/Dialog/DialogButton';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import { LinkRow } from '@/components/ui/links';
import { Badge, Icon, Inline } from '@/components/ui/mds';
import { editContentAction } from '../actions';
import type { LibraryItem } from '../api/library';
import { LIBRARY_KIND_ICONS, LIBRARY_KIND_LABELS } from '../contentKinds';
import { studioContentHref } from '../paths';
import { deleteConfirm } from './ContentActions';
import { isEmptyResource, ResourcePreview } from './ResourcePreview';

const PLAYS = ['audio', 'video'];

const usesText = (uses: number): string => (uses === 0 ? 'Not used' : `Used in ${uses} ${uses === 1 ? 'place' : 'places'}`);
const describe = (i: LibraryItem): string => [...(i.type === 'resources' ? [LIBRARY_KIND_LABELS[i.kind]] : []), usesText(i.uses), ...i.tags].join(' · ');

function Preview({ item }: { item: LibraryItem }) {
  if (!item.resource) return null;
  if (isEmptyResource(item.resource)) return <Badge tone="warning">Empty</Badge>;
  const plays = PLAYS.includes(item.kind);
  return (
    <DialogButton label={`${plays ? 'Play' : 'Preview'} ${item.title}`} title={item.title} icon={plays ? 'play' : 'eye'}>
      <ResourcePreview bare resource={item.resource} />
    </DialogButton>
  );
}

function more({ type, id, title, uses, shown }: LibraryItem): ActionMenuItem[] {
  const copy = { label: 'Make a copy', fields: { op: 'copyContent', type, id } };
  // In use: cannot be deleted; its own page says where it is used.
  if (uses > 0) return [copy];
  return [copy, { label: 'Delete for good', fields: { op: 'deleteContent', type, id }, confirm: deleteConfirm(title, shown), done: 'Deleted' }];
}

export function LibraryRow({ item }: { item: LibraryItem }) {
  return (
    <LinkRow
      pane
      href={studioContentHref(item.type, item.id)}
      leading={<Icon name={LIBRARY_KIND_ICONS[item.kind]} />}
      title={item.title}
      description={describe(item)}
      trailing={
        item.shown || item.status ? (
          <Inline gap="tight" wrap>
            {item.shown ? <Badge tone="success">In member library</Badge> : null}
            {item.status ? <PublishStatusBadge status={item.status} /> : null}
          </Inline>
        ) : undefined
      }
      actions={
        <Inline gap="tight">
          <Preview item={item} />
          <ActionMenu label={`More for ${item.title}`} items={more(item)} action={editContentAction} />
        </Inline>
      }
    />
  );
}
