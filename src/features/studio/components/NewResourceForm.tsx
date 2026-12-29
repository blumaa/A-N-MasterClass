// New text, video or link: its name and content in one go. Files use LibraryUpload.
import { RichTextField } from '@/components/RichTextField/RichTextField';
import { Field, Input } from '@/components/ui/mds';
import { RESOURCE_TITLE_MAX, RESOURCE_URL_MAX } from '@/lib/data/types';
import { CommandForm } from './CommandForm';

/** Kinds that are typed, not uploaded. */
export const TYPED_KINDS = ['text', 'video', 'link'] as const;
export type TypedKind = (typeof TYPED_KINDS)[number];

const CONTENT: Record<TypedKind, React.ReactNode> = {
  text: (
    <Field label="Text">
      <RichTextField name="text" label="Text" defaultValue={null} />
    </Field>
  ),
  video: (
    <Field label="Vimeo link" hint="Paste the video's share link. Unlisted videos work too.">
      <Input name="video" required />
    </Field>
  ),
  link: (
    <Field label="Web address" hint="Starts with https://">
      <Input name="url" type="url" maxLength={RESOURCE_URL_MAX} required />
    </Field>
  ),
};

/** `stepId`: also puts it at the end of that step. */
export function NewResourceForm({ kind, stepId = '' }: { kind: TypedKind; stepId?: string }) {
  return (
    <CommandForm fields={{ op: 'createResource', kind, stepId }} submit={stepId ? 'Add' : 'Create'} done={stepId ? 'Added' : 'Created'}>
      <Field label="Name">
        <Input name="title" maxLength={RESOURCE_TITLE_MAX} required />
      </Field>
      {CONTENT[kind]}
    </CommandForm>
  );
}
