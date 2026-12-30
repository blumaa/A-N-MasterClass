// "…" menu of a step or a lesson: publish state and details, then what its place adds (opening rules, remove).
import { ActionMenu, type ActionMenuItem } from '@/components/ActionMenu/ActionMenu';
import type { Step } from '@/lib/data/types';
import { editContentAction } from '../actions';
import { itemFields, type BuiltType } from '../itemFields';
import { DetailsForm } from './DetailsForm';

type Props = { type: BuiltType; item: Step; extra?: ActionMenuItem[] };

/** Takes it out of this one place; never deletes. */
export const removeItem = (title: string, holder: 'program' | 'lesson' | 'step', fields: Record<string, string>): ActionMenuItem => ({
  label: `Remove from ${holder}`,
  fields,
  done: 'Removed',
  confirm: { title: `Remove "${title}" from this ${holder}?`, description: 'It stays in your Content library.', tone: 'warning' },
});

const statusItem = (type: BuiltType, { id, status }: Step): ActionMenuItem =>
  status === 'draft'
    ? { label: 'Publish', fields: { ...itemFields(type, id), status: 'published' }, done: 'Published' }
    : { label: 'Unpublish', fields: { ...itemFields(type, id), status: 'draft' }, done: 'Unpublished' };

export function ItemMenu({ type, item, extra = [] }: Props) {
  return (
    <ActionMenu
      label={`More for ${item.title}`}
      action={editContentAction}
      items={[
        statusItem(type, item),
        { label: 'Edit details', title: `Edit ${item.title}`, dialog: <DetailsForm type={type} item={item} /> },
        ...extra,
      ]}
    />
  );
}
