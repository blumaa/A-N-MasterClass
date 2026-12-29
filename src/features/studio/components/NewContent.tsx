'use client';
// "New" on the Content library: everything that is not a file. Files are dropped on the page itself.
import { ActionMenu, type ActionMenuItem } from '@/components/ActionMenu/ActionMenu';
import { Field, Input } from '@/components/ui/mds';
import { RESOURCE_TITLE_MAX } from '@/lib/data/types';
import { editContentAction } from '../actions';
import { LIBRARY_KIND_LABELS } from '../contentKinds';
import { CommandForm } from './CommandForm';
import { NewResourceForm, type TypedKind } from './NewResourceForm';

const TYPED: readonly TypedKind[] = ['text', 'video', 'link'];

function Named({ op }: { op: 'createStep' | 'createLesson' }) {
  return (
    <CommandForm fields={{ op }} submit="Create" done="Created">
      <Field label="Name">
        <Input name="title" maxLength={RESOURCE_TITLE_MAX} required />
      </Field>
    </CommandForm>
  );
}

const ITEMS: ActionMenuItem[] = [
  ...TYPED.map((kind) => ({
    label: LIBRARY_KIND_LABELS[kind],
    title: `New ${LIBRARY_KIND_LABELS[kind].toLowerCase()}`,
    dialog: <NewResourceForm kind={kind} />,
  })),
  { label: LIBRARY_KIND_LABELS.step, title: 'New step', dialog: <Named op="createStep" /> },
  { label: LIBRARY_KIND_LABELS.lesson, title: 'New lesson', dialog: <Named op="createLesson" /> },
];

export function NewContent() {
  return <ActionMenu label="New content" text="New" items={ITEMS} action={editContentAction} />;
}
