import preview from '#storybook/preview';
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { saved } from './sample';

const meta = preview.meta({ title: 'Components/Forms/Action form', component: ActionForm, tags: ['autodocs'] });

export const OneButton = meta.story({ args: { action: saved, fields: {}, submit: 'Publish' } });
export const AsksFirst = meta.story({ args: { action: saved, fields: {}, submit: 'Delete', variant: 'danger', confirm: { title: 'Delete this lesson?', description: 'This cannot be undone.' } } });
