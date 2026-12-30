// Makes what the Content library list shows, right above it: files (drop, or type a text, video, link), a step, a lesson.
import { DialogButton } from '@/components/Dialog/DialogButton';
import { Field, Inline, Input, Stack } from '@/components/ui/mds';
import { RESOURCE_TITLE_MAX, type ContentType } from '@/lib/data/types';
import { LIBRARY_SECTIONS } from '../contentKinds';
import { CommandForm } from './CommandForm';
import { LibraryUpload } from './LibraryUpload';
import { TypedKindButtons } from './TypedKindButtons';

function Named({ op }: { op: 'createStep' | 'createLesson' }) {
  return (
    <CommandForm fields={{ op }} submit="Create" done="Created">
      <Field label="Name">
        <Input name="title" maxLength={RESOURCE_TITLE_MAX} required />
      </Field>
    </CommandForm>
  );
}

export function NewContent({ section }: { section: ContentType }) {
  return (
    <>
      {/* Hidden, not gone: a running upload goes on. */}
      <div hidden={section !== 'resources'}>
        <Stack gap="tight">
          <LibraryUpload />
          <Inline gap="tight" wrap>
            <TypedKindButtons />
          </Inline>
        </Stack>
      </div>
      {section === 'resources' ? null : (
        <div>
          <DialogButton key={section} label={`New ${LIBRARY_SECTIONS[section].one}`}>
            <Named op={section === 'steps' ? 'createStep' : 'createLesson'} />
          </DialogButton>
        </div>
      )}
    </>
  );
}
