// Title and description of a step or a lesson. Publishing is a command of its own (ItemMenu, ItemHead).
import { Field, Input, Textarea } from '@/components/ui/mds';
import type { Step } from '@/lib/data/types';
import { itemFields, type BuiltType } from '../itemFields';
import { CommandForm } from './CommandForm';

export function DetailsForm({ type, item }: { type: BuiltType; item: Step }) {
  return (
    <CommandForm fields={itemFields(type, item.id)} submit="Save">
      <Field label="Title">
        <Input name="title" defaultValue={item.title} required />
      </Field>
      <Field label="Description">
        <Textarea name="description" rows={3} defaultValue={item.description ?? ''} />
      </Field>
    </CommandForm>
  );
}
