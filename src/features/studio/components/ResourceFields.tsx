// Inputs of one library resource by kind. Shared by a step's block and the resource's own page.
// Files go straight to Storage in the space's library folder; the form saves path + size.
import { FileUpload } from '@/components/FileUpload/FileUpload';
import { ImageUpload } from '@/components/ImageUpload/ImageUpload';
import { RichTextField } from '@/components/RichTextField/RichTextField';
import { Field, Input } from '@/components/ui/mds';
import { ALT_TEXT_MAX, RESOURCE_TITLE_MAX, RESOURCE_URL_MAX, type Resource } from '@/lib/data/types';
import { studioResourceFileHref } from '../paths';

function KindFields({ resource }: { resource: Resource }) {
  switch (resource.kind) {
    case 'text':
      return (
        <Field label="Text">
          <RichTextField name="text" label="Text" defaultValue={resource.text} />
        </Field>
      );
    case 'video':
      return (
        <Field label="Vimeo link" hint="Paste the video's share link. Unlisted videos work too.">
          <Input name="video" defaultValue={resource.vimeoId ?? ''} />
        </Field>
      );
    case 'link':
      return (
        <Field label="Web address" hint="Starts with https://">
          <Input name="url" type="url" maxLength={RESOURCE_URL_MAX} defaultValue={resource.url ?? ''} />
        </Field>
      );
    case 'picture':
      return (
        <>
          <ImageUpload
            name="filePath"
            label="Picture"
            target="library"
            current={resource.filePath ? { path: resource.filePath, src: studioResourceFileHref(resource.id) } : undefined}
          />
          <Field label="Picture description" hint="For people using screen readers: say what the picture shows.">
            <Input name="altText" maxLength={ALT_TEXT_MAX} defaultValue={resource.altText ?? ''} />
          </Field>
        </>
      );
    case 'document':
    case 'audio':
      return (
        <FileUpload
          kind={resource.kind}
          label={resource.filePath ? 'Replace the file' : 'Choose or drop a file'}
          pathName="filePath"
          sizeName="fileSize"
          current={resource.filePath ? { path: resource.filePath, bytes: resource.fileSize ?? 0 } : undefined}
        />
      );
  }
}

export function ResourceFields({ resource }: { resource: Resource }) {
  return (
    <>
      <Field label="Name" hint="Shown in your Content library.">
        <Input name="title" defaultValue={resource.title} maxLength={RESOURCE_TITLE_MAX} required />
      </Field>
      <KindFields resource={resource} />
    </>
  );
}
