import preview from '#storybook/preview';
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { DialogButton } from '@/components/Dialog/DialogButton';
import { Field, Input } from '@/components/ui/mds';
import { saved } from './sample';

const meta = preview.meta({ title: 'Components/Actions/Dialog button', component: DialogButton, tags: ['autodocs'] });

const form = (
  <ActionForm action={saved} fields={{}} submit="Create" done="Created">
    <Field label="Name">
      <Input name="title" required />
    </Field>
  </ActionForm>
);

export const Default = meta.story({ args: { label: 'New program', children: form } });
export const IconOnly = meta.story({ args: { label: 'Preview', icon: 'image', children: 'Content shows here.' } });
