import preview from '#storybook/preview';
import { ActionForm, type ActionFormProps } from '@/components/ActionForm/ActionForm';
import { MoveButtons } from '@/components/MoveButtons/MoveButtons';
import { saved } from './sample';

const Form = (props: Omit<ActionFormProps, 'action'>) => <ActionForm {...props} action={saved} />;

const meta = preview.meta({ title: 'Components/Forms/Move buttons', component: MoveButtons, tags: ['autodocs'] });

export const Middle = meta.story({ args: { form: Form, fields: {}, first: false, last: false } });
export const First = meta.story({ args: { form: Form, fields: {}, first: true, last: false } });
