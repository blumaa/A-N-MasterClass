// Studio > Content library > one resource: its content, tags, where it is used.
import { Field, Input, Stack } from '@/components/ui/mds';
import { RESOURCE_TAGS_MAX } from '@/lib/data/types';
import type { LibraryResource } from '../api/library';
import { CommandForm } from './CommandForm';
import { ContentActions } from './ContentActions';
import { ResourceFields } from './ResourceFields';
import { SharedNote } from './SharedNote';

export function ResourceEditor({ data }: { data: LibraryResource }) {
  const { resource, places } = data;
  return (
    <Stack gap="loose">
      <SharedNote uses={places.length} holder="step" />
      <CommandForm fields={{ op: 'updateResource', resourceId: resource.id }} submit="Save">
        <ResourceFields resource={resource} />
        <Field label="Tags" hint={`Words to find it by, with commas between. Up to ${RESOURCE_TAGS_MAX}.`}>
          <Input name="tags" defaultValue={resource.tags.join(', ')} />
        </Field>
      </CommandForm>
      <ContentActions type="resources" id={resource.id} title={resource.title} places={places} />
    </Stack>
  );
}
