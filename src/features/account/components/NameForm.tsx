// First visit to an organization: one name, nothing else.
import { ActionForm, type FormAction } from '@/components/ActionForm/ActionForm';
import { Field, Input } from '@/components/ui/mds';
import { NAME_MAX } from '../api/limits';

export function NameForm({ action, next }: { action: FormAction; next: string }) {
  return (
    <ActionForm action={action} fields={{ next }} submit="Continue">
      <Field label="Your name" hint="Other members see it. You can change it later in Settings.">
        <Input name="displayName" autoComplete="name" maxLength={NAME_MAX} required />
      </Field>
    </ActionForm>
  );
}
