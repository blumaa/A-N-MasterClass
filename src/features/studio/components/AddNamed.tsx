// "Add lesson" / "Add step": a new one by title, or one that is in the library already.
import { DialogButton } from '@/components/Dialog/DialogButton';
import { Field, Input, Stack } from '@/components/ui/mds';
import { RESOURCE_TITLE_MAX } from '@/lib/data/types';
import { CommandForm } from './CommandForm';
import { LibraryPicker, type PickerItem } from './LibraryPicker';

type Props = {
  what: 'lesson' | 'step';
  variant?: 'primary' | 'secondary';
  /** Command that makes a new one here. */
  create: Record<string, string>;
  /** Command that places one from the library. */
  pick: { fields: Record<string, string>; idName: string; items: PickerItem[] };
};

export function AddNamed({ what, variant = 'secondary', create, pick }: Props) {
  return (
    <DialogButton label={`Add ${what}`} variant={variant}>
      <Stack gap="loose">
        <CommandForm fields={create} submit={`Create ${what}`} done="Added">
          <Field label={`New ${what} title`}>
            <Input name="title" maxLength={RESOURCE_TITLE_MAX} required />
          </Field>
        </CommandForm>
        <LibraryPicker label={`Or pick a ${what} from your library`} {...pick} />
      </Stack>
    </DialogButton>
  );
}
