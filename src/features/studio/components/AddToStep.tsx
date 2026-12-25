// "Add" in a step: pick from the library, make something new (it is saved to the library too), or a quiz.
import { ChoiceSelect } from '@/components/fields/fields';
import { Field, Heading, Input, Stack } from '@/components/ui/mds';
import { RESOURCE_KINDS, RESOURCE_TITLE_MAX, type Resource } from '@/lib/data/types';
import { RESOURCE_KIND_LABELS } from '../contentKinds';
import { CommandForm } from './CommandForm';
import { LibraryPicker } from './LibraryPicker';

const noteOf = (r: Resource): string => [RESOURCE_KIND_LABELS[r.kind], ...r.tags].join(' · ');

export function AddToStep({ stepId, resources }: { stepId: string; resources: Resource[] }) {
  return (
    <Stack gap="base">
      <Heading level={2} variant="subtitle">
        Add to this step
      </Heading>
      <LibraryPicker
        label="Pick from your library"
        fields={{ op: 'addResource', stepId }}
        idName="resourceId"
        items={resources.map((r) => ({ id: r.id, title: r.title, note: noteOf(r) }))}
      />
      <CommandForm inline fields={{ op: 'createResource', stepId }} submit="Make new" variant="primary" done="Added">
        <ChoiceSelect name="kind" label="Type" value="text" options={RESOURCE_KINDS} labels={RESOURCE_KIND_LABELS} />
        <Field label="Name of the new content">
          <Input name="title" maxLength={RESOURCE_TITLE_MAX} required />
        </Field>
      </CommandForm>
      <CommandForm inline fields={{ op: 'addQuiz', stepId }} submit="Add a quiz" done="Added" />
    </Stack>
  );
}
