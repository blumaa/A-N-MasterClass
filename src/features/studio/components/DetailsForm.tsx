// Title, description and publish state of a step or a lesson.
import { StatusSelect } from '@/components/StatusSelect/StatusSelect';
import { Field, Input, Textarea } from '@/components/ui/mds';
import type { Step } from '@/lib/data/types';
import { CommandForm } from './CommandForm';

type Props = { item: Step; fields: Record<string, string>; submit: string };

export function DetailsForm({ item, fields, submit }: Props) {
  return (
    <CommandForm fields={fields} submit={submit}>
      <Field label="Title">
        <Input name="title" defaultValue={item.title} required />
      </Field>
      <Field label="Description">
        <Textarea name="description" rows={3} defaultValue={item.description ?? ''} />
      </Field>
      <StatusSelect value={item.status} />
    </CommandForm>
  );
}
