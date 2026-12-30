// Studio > Content library > one resource: the content as members get it, then its fields, tags, where it is used.
import { YesNoSelect } from '@/components/fields/fields';
import { Field, Input, Stack, Text } from '@/components/ui/mds';
import { RESOURCE_TAGS_MAX } from '@/lib/data/types';
import type { LibraryResource } from '../api/library';
import { CommandForm } from './CommandForm';
import { ContentActions } from './ContentActions';
import { ResourceFields } from './ResourceFields';
import { ResourcePreview } from './ResourcePreview';
import { SharedNote } from './SharedNote';

export function ResourceEditor({ data }: { data: LibraryResource }) {
  const { resource, places, memberLibraryOn } = data;
  return (
    <Stack gap="loose">
      <ResourcePreview resource={resource} />
      <SharedNote uses={places.length} holder="step" />
      <CommandForm fields={{ op: 'updateResource', resourceId: resource.id }} submit="Save">
        <ResourceFields resource={resource} />
        <Field label="Tags" hint={`Words to find it by, with commas between. Up to ${RESOURCE_TAGS_MAX}.`}>
          <Input name="tags" defaultValue={resource.tags.join(', ')} />
        </Field>
        <YesNoSelect name="inLibrary" label="Member library" value={resource.inLibrary} yes="Show in library" no="Do not show" />
        {memberLibraryOn ? null : (
          <Text tone="muted" variant="note">
            Your member library is off, so members do not see it yet. The owner or an admin turns it on in Content library.
          </Text>
        )}
      </CommandForm>
      <ContentActions type="resources" id={resource.id} title={resource.title} places={places} inMemberLibrary={memberLibraryOn && resource.inLibrary} />
    </Stack>
  );
}
